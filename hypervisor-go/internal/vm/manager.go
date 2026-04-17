package vm

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/google/uuid"
	log "github.com/sirupsen/logrus"

	"github.com/KolyanCat128/HFL/hypervisor/internal/config"
)

type VMStatus string

const (
	StatusCreating  VMStatus = "CREATING"
	StatusStopped   VMStatus = "STOPPED"
	StatusRunning   VMStatus = "RUNNING"
	StatusPaused    VMStatus = "PAUSED"
	StatusMigrating VMStatus = "MIGRATING"
	StatusError     VMStatus = "ERROR"
)

type DiskFormat string

const (
	FormatQCOW2 DiskFormat = "qcow2"
	FormatRaw   DiskFormat = "raw"
	FormatVMDK  DiskFormat = "vmdk"
	FormatVHDX  DiskFormat = "vhdx"
)

type VMConfig struct {
	ID          string     `json:"id"`
	Name        string     `json:"name"`
	CPUs        int        `json:"cpus"`
	MemoryMB    int        `json:"memory_mb"`
	DiskGB      int        `json:"disk_gb"`
	DiskFormat  DiskFormat `json:"disk_format"`
	OS          string     `json:"os"`
	ISOPath     string     `json:"iso_path,omitempty"`
	NetworkMode string     `json:"network_mode"`
	BridgeName  string     `json:"bridge_name,omitempty"`
	MACAddress  string     `json:"mac_address,omitempty"`
	VNCPort     int        `json:"vnc_port"`
	EnableKVM   bool       `json:"enable_kvm"`
	CloudInit   string     `json:"cloud_init,omitempty"`
	ExtraArgs   []string   `json:"extra_args,omitempty"`
}

type VM struct {
	Config    VMConfig  `json:"config"`
	Status    VMStatus  `json:"status"`
	PID       int       `json:"pid"`
	MonSocket string    `json:"mon_socket"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type Snapshot struct {
	ID        string    `json:"id"`
	VMID      string    `json:"vm_id"`
	Name      string    `json:"name"`
	DiskFile  string    `json:"disk_file"`
	CreatedAt time.Time `json:"created_at"`
	SizeMB    int64     `json:"size_mb"`
}

type Manager struct {
	cfg       *config.Config
	mu        sync.RWMutex
	vms       map[string]*VM
	processes map[string]*exec.Cmd
	stateDir  string
	diskDir   string
}

func NewManager(cfg *config.Config) *Manager {
	stateDir := filepath.Join(cfg.DataDir, "vms")
	diskDir := filepath.Join(cfg.StorageDir, "disks")
	os.MkdirAll(stateDir, 0755)
	os.MkdirAll(diskDir, 0755)

	m := &Manager{
		cfg:       cfg,
		vms:       make(map[string]*VM),
		processes: make(map[string]*exec.Cmd),
		stateDir:  stateDir,
		diskDir:   diskDir,
	}
	m.loadState()
	return m
}

func (m *Manager) Create(vmCfg VMConfig) (*VM, error) {
	m.mu.Lock()
	defer m.mu.Unlock()

	if vmCfg.ID == "" {
		vmCfg.ID = uuid.New().String()
	}
	if vmCfg.DiskFormat == "" {
		vmCfg.DiskFormat = FormatQCOW2
	}
	if vmCfg.VNCPort == 0 {
		vmCfg.VNCPort = m.allocateVNCPort()
	}
	if vmCfg.MACAddress == "" {
		vmCfg.MACAddress = generateMAC()
	}
	if vmCfg.EnableKVM {
		vmCfg.EnableKVM = m.cfg.EnableKVM
	}

	// Create disk image
	diskPath := m.diskPath(vmCfg.ID)
	if err := m.createDisk(diskPath, vmCfg.DiskGB, vmCfg.DiskFormat); err != nil {
		return nil, fmt.Errorf("failed to create disk: %w", err)
	}

	vm := &VM{
		Config:    vmCfg,
		Status:    StatusStopped,
		MonSocket: filepath.Join(m.stateDir, vmCfg.ID+".mon"),
		CreatedAt: time.Now(),
		UpdatedAt: time.Now(),
	}

	m.vms[vmCfg.ID] = vm
	m.saveVM(vm)

	log.WithFields(log.Fields{
		"vm_id": vmCfg.ID,
		"name":  vmCfg.Name,
		"cpus":  vmCfg.CPUs,
		"mem":   vmCfg.MemoryMB,
		"disk":  vmCfg.DiskGB,
	}).Info("VM created")

	return vm, nil
}

func (m *Manager) Start(vmID string) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	vm, exists := m.vms[vmID]
	if !exists {
		return fmt.Errorf("vm %s not found", vmID)
	}
	if vm.Status == StatusRunning {
		return fmt.Errorf("vm %s already running", vmID)
	}

	args := m.buildQemuArgs(vm)
	cmd := exec.Command(m.cfg.QemuBinary, args...)
	cmd.Stdout = os.Stdout
	cmd.Stderr = os.Stderr

	if err := cmd.Start(); err != nil {
		vm.Status = StatusError
		m.saveVM(vm)
		return fmt.Errorf("failed to start QEMU: %w", err)
	}

	vm.PID = cmd.Process.Pid
	vm.Status = StatusRunning
	vm.UpdatedAt = time.Now()
	m.processes[vmID] = cmd
	m.saveVM(vm)

	// Monitor process in background
	go m.monitorProcess(vmID, cmd)

	log.WithFields(log.Fields{
		"vm_id": vmID,
		"pid":   vm.PID,
	}).Info("VM started")

	return nil
}

func (m *Manager) Stop(vmID string) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	vm, exists := m.vms[vmID]
	if !exists {
		return fmt.Errorf("vm %s not found", vmID)
	}
	if vm.Status != StatusRunning {
		return fmt.Errorf("vm %s is not running", vmID)
	}

	// Send system_powerdown via QMP monitor socket
	if err := m.qmpCommand(vm.MonSocket, `{"execute":"system_powerdown"}`); err != nil {
		// Fallback: kill process
		if cmd, ok := m.processes[vmID]; ok {
			cmd.Process.Kill()
		}
	}

	vm.Status = StatusStopped
	vm.PID = 0
	vm.UpdatedAt = time.Now()
	delete(m.processes, vmID)
	m.saveVM(vm)

	log.WithField("vm_id", vmID).Info("VM stopped")
	return nil
}

func (m *Manager) ForceStop(vmID string) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	vm, exists := m.vms[vmID]
	if !exists {
		return fmt.Errorf("vm %s not found", vmID)
	}

	if cmd, ok := m.processes[vmID]; ok {
		cmd.Process.Kill()
		delete(m.processes, vmID)
	}

	vm.Status = StatusStopped
	vm.PID = 0
	vm.UpdatedAt = time.Now()
	m.saveVM(vm)

	log.WithField("vm_id", vmID).Info("VM force-stopped")
	return nil
}

func (m *Manager) Pause(vmID string) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	vm, exists := m.vms[vmID]
	if !exists {
		return fmt.Errorf("vm %s not found", vmID)
	}
	if vm.Status != StatusRunning {
		return fmt.Errorf("vm %s is not running", vmID)
	}

	if err := m.qmpCommand(vm.MonSocket, `{"execute":"stop"}`); err != nil {
		return fmt.Errorf("failed to pause: %w", err)
	}

	vm.Status = StatusPaused
	vm.UpdatedAt = time.Now()
	m.saveVM(vm)
	return nil
}

func (m *Manager) Resume(vmID string) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	vm, exists := m.vms[vmID]
	if !exists {
		return fmt.Errorf("vm %s not found", vmID)
	}
	if vm.Status != StatusPaused {
		return fmt.Errorf("vm %s is not paused", vmID)
	}

	if err := m.qmpCommand(vm.MonSocket, `{"execute":"cont"}`); err != nil {
		return fmt.Errorf("failed to resume: %w", err)
	}

	vm.Status = StatusRunning
	vm.UpdatedAt = time.Now()
	m.saveVM(vm)
	return nil
}

func (m *Manager) Delete(vmID string) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	vm, exists := m.vms[vmID]
	if !exists {
		return fmt.Errorf("vm %s not found", vmID)
	}
	if vm.Status == StatusRunning {
		return fmt.Errorf("vm %s is running, stop it first", vmID)
	}

	// Remove disk
	os.Remove(m.diskPath(vmID))
	// Remove state
	os.Remove(filepath.Join(m.stateDir, vmID+".json"))
	// Remove monitor socket
	os.Remove(vm.MonSocket)

	delete(m.vms, vmID)
	log.WithField("vm_id", vmID).Info("VM deleted")
	return nil
}

func (m *Manager) Resize(vmID string, cpus, memoryMB int) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	vm, exists := m.vms[vmID]
	if !exists {
		return fmt.Errorf("vm %s not found", vmID)
	}

	if cpus > 0 {
		vm.Config.CPUs = cpus
	}
	if memoryMB > 0 {
		vm.Config.MemoryMB = memoryMB
	}

	vm.UpdatedAt = time.Now()
	m.saveVM(vm)
	return nil
}

func (m *Manager) Get(vmID string) (*VM, error) {
	m.mu.RLock()
	defer m.mu.RUnlock()

	vm, exists := m.vms[vmID]
	if !exists {
		return nil, fmt.Errorf("vm %s not found", vmID)
	}
	return vm, nil
}

func (m *Manager) List() []*VM {
	m.mu.RLock()
	defer m.mu.RUnlock()

	list := make([]*VM, 0, len(m.vms))
	for _, vm := range m.vms {
		list = append(list, vm)
	}
	return list
}

func (m *Manager) CreateSnapshot(vmID, name string) (*Snapshot, error) {
	m.mu.Lock()
	defer m.mu.Unlock()

	vm, exists := m.vms[vmID]
	if !exists {
		return nil, fmt.Errorf("vm %s not found", vmID)
	}

	snapID := uuid.New().String()
	snapDir := filepath.Join(m.stateDir, vmID, "snapshots")
	os.MkdirAll(snapDir, 0755)
	snapDisk := filepath.Join(snapDir, snapID+".qcow2")

	// Create CoW snapshot
	srcDisk := m.diskPath(vmID)
	cmd := exec.Command(m.cfg.QemuImgBinary, "create", "-f", "qcow2", "-b", srcDisk, "-F", string(vm.Config.DiskFormat), snapDisk)
	if out, err := cmd.CombinedOutput(); err != nil {
		return nil, fmt.Errorf("snapshot failed: %s: %w", string(out), err)
	}

	snap := &Snapshot{
		ID:        snapID,
		VMID:      vmID,
		Name:      name,
		DiskFile:  snapDisk,
		CreatedAt: time.Now(),
	}

	// Save snapshot metadata
	data, _ := json.Marshal(snap)
	os.WriteFile(filepath.Join(snapDir, snapID+".json"), data, 0644)

	log.WithFields(log.Fields{
		"vm_id":   vmID,
		"snap_id": snapID,
		"name":    name,
	}).Info("Snapshot created")

	return snap, nil
}

func (m *Manager) ListSnapshots(vmID string) ([]*Snapshot, error) {
	snapDir := filepath.Join(m.stateDir, vmID, "snapshots")
	entries, err := os.ReadDir(snapDir)
	if err != nil {
		return []*Snapshot{}, nil
	}

	var snaps []*Snapshot
	for _, e := range entries {
		if !strings.HasSuffix(e.Name(), ".json") {
			continue
		}
		data, err := os.ReadFile(filepath.Join(snapDir, e.Name()))
		if err != nil {
			continue
		}
		var snap Snapshot
		if json.Unmarshal(data, &snap) == nil {
			snaps = append(snaps, &snap)
		}
	}
	return snaps, nil
}

func (m *Manager) RevertSnapshot(vmID, snapID string) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	vm, exists := m.vms[vmID]
	if !exists {
		return fmt.Errorf("vm %s not found", vmID)
	}
	if vm.Status == StatusRunning {
		return fmt.Errorf("vm must be stopped to revert snapshot")
	}

	snapDisk := filepath.Join(m.stateDir, vmID, "snapshots", snapID+".qcow2")
	if _, err := os.Stat(snapDisk); os.IsNotExist(err) {
		return fmt.Errorf("snapshot %s not found", snapID)
	}

	dstDisk := m.diskPath(vmID)
	// Rebase: commit snapshot onto base
	cmd := exec.Command(m.cfg.QemuImgBinary, "convert", "-f", "qcow2", "-O", string(vm.Config.DiskFormat), snapDisk, dstDisk)
	if out, err := cmd.CombinedOutput(); err != nil {
		return fmt.Errorf("revert failed: %s: %w", string(out), err)
	}

	vm.UpdatedAt = time.Now()
	m.saveVM(vm)
	return nil
}

func (m *Manager) DeleteSnapshot(vmID, snapID string) error {
	snapDir := filepath.Join(m.stateDir, vmID, "snapshots")
	os.Remove(filepath.Join(snapDir, snapID+".qcow2"))
	os.Remove(filepath.Join(snapDir, snapID+".json"))
	return nil
}

func (m *Manager) Migrate(_ context.Context, vmID, targetHost string, liveMigration bool) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	vm, exists := m.vms[vmID]
	if !exists {
		return fmt.Errorf("vm %s not found", vmID)
	}

	if liveMigration && vm.Status != StatusRunning {
		return fmt.Errorf("live migration requires running VM")
	}

	vm.Status = StatusMigrating
	m.saveVM(vm)

	migrateURI := fmt.Sprintf("tcp:%s:0", targetHost)
	qmpCmd := fmt.Sprintf(`{"execute":"migrate","arguments":{"uri":"%s"}}`, migrateURI)

	if err := m.qmpCommand(vm.MonSocket, qmpCmd); err != nil {
		vm.Status = StatusRunning
		m.saveVM(vm)
		return fmt.Errorf("migration failed: %w", err)
	}

	log.WithFields(log.Fields{
		"vm_id":  vmID,
		"target": targetHost,
		"live":   liveMigration,
	}).Info("VM migration initiated")

	return nil
}

func (m *Manager) ResizeDisk(vmID string, newSizeGB int) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	vm, exists := m.vms[vmID]
	if !exists {
		return fmt.Errorf("vm %s not found", vmID)
	}
	if vm.Status == StatusRunning {
		return fmt.Errorf("stop VM before resizing disk")
	}

	diskPath := m.diskPath(vmID)
	sizeArg := fmt.Sprintf("%dG", newSizeGB)
	cmd := exec.Command(m.cfg.QemuImgBinary, "resize", diskPath, sizeArg)
	if out, err := cmd.CombinedOutput(); err != nil {
		return fmt.Errorf("resize failed: %s: %w", string(out), err)
	}

	vm.Config.DiskGB = newSizeGB
	vm.UpdatedAt = time.Now()
	m.saveVM(vm)
	return nil
}

func (m *Manager) GetConsoleURL(vmID string) (string, error) {
	m.mu.RLock()
	defer m.mu.RUnlock()

	vm, exists := m.vms[vmID]
	if !exists {
		return "", fmt.Errorf("vm %s not found", vmID)
	}
	if vm.Status != StatusRunning {
		return "", fmt.Errorf("vm not running")
	}

	return fmt.Sprintf("vnc://localhost:%d", vm.Config.VNCPort), nil
}

// --- Internal helpers ---

func (m *Manager) buildQemuArgs(vm *VM) []string {
	args := []string{
		"-name", vm.Config.Name,
		"-m", strconv.Itoa(vm.Config.MemoryMB),
		"-smp", strconv.Itoa(vm.Config.CPUs),
		"-drive", fmt.Sprintf("file=%s,format=%s,if=virtio", m.diskPath(vm.Config.ID), vm.Config.DiskFormat),
		"-vnc", fmt.Sprintf(":%d", vm.Config.VNCPort-5900),
		"-qmp", fmt.Sprintf("unix:%s,server,nowait", vm.MonSocket),
		"-daemonize",
		"-pidfile", filepath.Join(m.stateDir, vm.Config.ID+".pid"),
	}

	if vm.Config.EnableKVM {
		args = append(args, "-enable-kvm", "-cpu", "host")
	}

	if vm.Config.ISOPath != "" {
		args = append(args, "-cdrom", vm.Config.ISOPath)
		args = append(args, "-boot", "d")
	}

	switch vm.Config.NetworkMode {
	case "bridge":
		bridge := vm.Config.BridgeName
		if bridge == "" {
			bridge = m.cfg.BridgeName
		}
		args = append(args, "-netdev", fmt.Sprintf("bridge,id=net0,br=%s", bridge))
		args = append(args, "-device", fmt.Sprintf("virtio-net-pci,netdev=net0,mac=%s", vm.Config.MACAddress))
	case "nat":
		args = append(args, "-netdev", "user,id=net0")
		args = append(args, "-device", fmt.Sprintf("virtio-net-pci,netdev=net0,mac=%s", vm.Config.MACAddress))
	default:
		args = append(args, "-nic", "none")
	}

	args = append(args, vm.Config.ExtraArgs...)
	return args
}

func (m *Manager) createDisk(path string, sizeGB int, format DiskFormat) error {
	cmd := exec.Command(m.cfg.QemuImgBinary, "create", "-f", string(format), path, fmt.Sprintf("%dG", sizeGB))
	if out, err := cmd.CombinedOutput(); err != nil {
		return fmt.Errorf("%s: %w", string(out), err)
	}
	return nil
}

func (m *Manager) diskPath(vmID string) string {
	return filepath.Join(m.diskDir, vmID+".qcow2")
}

func (m *Manager) saveVM(vm *VM) {
	data, err := json.MarshalIndent(vm, "", "  ")
	if err != nil {
		log.WithError(err).Error("Failed to marshal VM state")
		return
	}
	path := filepath.Join(m.stateDir, vm.Config.ID+".json")
	os.WriteFile(path, data, 0644)
}

func (m *Manager) loadState() {
	entries, err := os.ReadDir(m.stateDir)
	if err != nil {
		return
	}

	for _, e := range entries {
		if !strings.HasSuffix(e.Name(), ".json") || strings.Contains(e.Name(), "/") {
			continue
		}
		data, err := os.ReadFile(filepath.Join(m.stateDir, e.Name()))
		if err != nil {
			continue
		}
		var vm VM
		if err := json.Unmarshal(data, &vm); err != nil {
			continue
		}

		// Check if process is still running
		if vm.PID > 0 {
			if process, err := os.FindProcess(vm.PID); err == nil {
				// On Unix, FindProcess always succeeds; send signal 0 to check
				if err := process.Signal(os.Signal(nil)); err != nil {
					vm.Status = StatusStopped
					vm.PID = 0
				}
			} else {
				vm.Status = StatusStopped
				vm.PID = 0
			}
		}

		m.vms[vm.Config.ID] = &vm
		log.WithFields(log.Fields{
			"vm_id":  vm.Config.ID,
			"name":   vm.Config.Name,
			"status": vm.Status,
		}).Debug("Loaded VM from state")
	}

	log.WithField("count", len(m.vms)).Info("Loaded VMs from state")
}

func (m *Manager) monitorProcess(vmID string, cmd *exec.Cmd) {
	cmd.Wait()

	m.mu.Lock()
	defer m.mu.Unlock()

	if vm, exists := m.vms[vmID]; exists {
		if vm.Status == StatusRunning {
			vm.Status = StatusStopped
			vm.PID = 0
			vm.UpdatedAt = time.Now()
			m.saveVM(vm)
			log.WithField("vm_id", vmID).Warn("VM process exited unexpectedly")
		}
	}
	delete(m.processes, vmID)
}

func (m *Manager) qmpCommand(socketPath, command string) error {
	// Connect to QMP unix socket and send command
	conn, err := dialUnix(socketPath)
	if err != nil {
		return fmt.Errorf("qmp connect: %w", err)
	}
	defer conn.Close()

	// Read greeting
	buf := make([]byte, 4096)
	conn.Read(buf)

	// Send qmp_capabilities
	conn.Write([]byte(`{"execute":"qmp_capabilities"}` + "\n"))
	conn.Read(buf)

	// Send actual command
	conn.Write([]byte(command + "\n"))
	n, err := conn.Read(buf)
	if err != nil {
		return fmt.Errorf("qmp read: %w", err)
	}

	response := string(buf[:n])
	if strings.Contains(response, "error") {
		return fmt.Errorf("qmp error: %s", response)
	}

	return nil
}

func (m *Manager) allocateVNCPort() int {
	maxPort := 5900
	for _, vm := range m.vms {
		if vm.Config.VNCPort > maxPort {
			maxPort = vm.Config.VNCPort
		}
	}
	return maxPort + 1
}

func generateMAC() string {
	id := uuid.New()
	b := id[:]
	return fmt.Sprintf("52:54:00:%02x:%02x:%02x", b[0], b[1], b[2])
}
