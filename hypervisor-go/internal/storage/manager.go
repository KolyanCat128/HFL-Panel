package storage

import (
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"sync"

	log "github.com/sirupsen/logrus"
)

type PoolType string

const (
	PoolDir  PoolType = "dir"
	PoolLVM  PoolType = "lvm"
	PoolCeph PoolType = "ceph"
	PoolZFS  PoolType = "zfs"
	PoolNFS  PoolType = "nfs"
)

type StoragePool struct {
	Name      string   `json:"name"`
	Type      PoolType `json:"type"`
	Path      string   `json:"path"`
	TotalGB   int      `json:"total_gb"`
	UsedGB    int      `json:"used_gb"`
	Available bool     `json:"available"`
}

type Volume struct {
	Name     string `json:"name"`
	Pool     string `json:"pool"`
	Path     string `json:"path"`
	Format   string `json:"format"`
	SizeGB   int    `json:"size_gb"`
	Attached string `json:"attached_to,omitempty"`
}

type Manager struct {
	mu    sync.Mutex
	pools map[string]*StoragePool
	vols  map[string]*Volume
	base  string
}

func NewManager(baseDir string) *Manager {
	os.MkdirAll(baseDir, 0755)
	m := &Manager{
		pools: make(map[string]*StoragePool),
		vols:  make(map[string]*Volume),
		base:  baseDir,
	}

	// Create default pool
	m.pools["default"] = &StoragePool{
		Name:      "default",
		Type:      PoolDir,
		Path:      filepath.Join(baseDir, "default"),
		Available: true,
	}
	os.MkdirAll(filepath.Join(baseDir, "default"), 0755)

	return m
}

func (m *Manager) CreatePool(pool StoragePool) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	if _, exists := m.pools[pool.Name]; exists {
		return fmt.Errorf("pool %s already exists", pool.Name)
	}

	switch pool.Type {
	case PoolDir:
		if pool.Path == "" {
			pool.Path = filepath.Join(m.base, pool.Name)
		}
		os.MkdirAll(pool.Path, 0755)
	case PoolLVM:
		// Verify VG exists
		out, err := exec.Command("vgs", pool.Name).CombinedOutput()
		if err != nil {
			return fmt.Errorf("LVM VG %s not found: %s", pool.Name, string(out))
		}
	case PoolCeph:
		// Verify Ceph pool
		out, err := exec.Command("rbd", "pool", "stats", pool.Name).CombinedOutput()
		if err != nil {
			return fmt.Errorf("Ceph pool %s not found: %s", pool.Name, string(out))
		}
	case PoolZFS:
		out, err := exec.Command("zfs", "list", pool.Name).CombinedOutput()
		if err != nil {
			return fmt.Errorf("ZFS dataset %s not found: %s", pool.Name, string(out))
		}
	case PoolNFS:
		if pool.Path == "" {
			return fmt.Errorf("NFS pool requires mount path")
		}
	}

	pool.Available = true
	m.pools[pool.Name] = &pool
	log.WithFields(log.Fields{
		"name": pool.Name,
		"type": pool.Type,
	}).Info("Storage pool created")
	return nil
}

func (m *Manager) DeletePool(name string) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	pool, exists := m.pools[name]
	if !exists {
		return fmt.Errorf("pool %s not found", name)
	}
	if name == "default" {
		return fmt.Errorf("cannot delete default pool")
	}

	// Check for volumes
	for _, v := range m.vols {
		if v.Pool == name {
			return fmt.Errorf("pool has volumes, remove them first")
		}
	}

	if pool.Type == PoolDir {
		os.RemoveAll(pool.Path)
	}

	delete(m.pools, name)
	return nil
}

func (m *Manager) ListPools() []*StoragePool {
	m.mu.Lock()
	defer m.mu.Unlock()

	result := make([]*StoragePool, 0, len(m.pools))
	for _, p := range m.pools {
		result = append(result, p)
	}
	return result
}

func (m *Manager) CreateVolume(poolName, volName, format string, sizeGB int) (*Volume, error) {
	m.mu.Lock()
	defer m.mu.Unlock()

	pool, exists := m.pools[poolName]
	if !exists {
		return nil, fmt.Errorf("pool %s not found", poolName)
	}

	key := poolName + "/" + volName
	if _, exists := m.vols[key]; exists {
		return nil, fmt.Errorf("volume %s already exists in pool %s", volName, poolName)
	}

	var volPath string
	switch pool.Type {
	case PoolDir:
		volPath = filepath.Join(pool.Path, volName+"."+format)
		cmd := exec.Command("qemu-img", "create", "-f", format, volPath, fmt.Sprintf("%dG", sizeGB))
		if out, err := cmd.CombinedOutput(); err != nil {
			return nil, fmt.Errorf("create volume: %s: %w", string(out), err)
		}
	case PoolLVM:
		cmd := exec.Command("lvcreate", "-L", fmt.Sprintf("%dG", sizeGB), "-n", volName, poolName)
		if out, err := cmd.CombinedOutput(); err != nil {
			return nil, fmt.Errorf("lvcreate: %s: %w", string(out), err)
		}
		volPath = fmt.Sprintf("/dev/%s/%s", poolName, volName)
	case PoolCeph:
		cmd := exec.Command("rbd", "create", "--size", fmt.Sprintf("%dG", sizeGB), "--pool", poolName, volName)
		if out, err := cmd.CombinedOutput(); err != nil {
			return nil, fmt.Errorf("rbd create: %s: %w", string(out), err)
		}
		volPath = fmt.Sprintf("rbd:%s/%s", poolName, volName)
	case PoolZFS:
		ds := fmt.Sprintf("%s/%s", poolName, volName)
		cmd := exec.Command("zfs", "create", "-V", fmt.Sprintf("%dG", sizeGB), ds)
		if out, err := cmd.CombinedOutput(); err != nil {
			return nil, fmt.Errorf("zfs create: %s: %w", string(out), err)
		}
		volPath = "/dev/zvol/" + ds
	}

	vol := &Volume{
		Name:   volName,
		Pool:   poolName,
		Path:   volPath,
		Format: format,
		SizeGB: sizeGB,
	}
	m.vols[key] = vol

	log.WithFields(log.Fields{
		"pool":   poolName,
		"volume": volName,
		"size":   sizeGB,
		"format": format,
	}).Info("Volume created")
	return vol, nil
}

func (m *Manager) DeleteVolume(poolName, volName string) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	key := poolName + "/" + volName
	vol, exists := m.vols[key]
	if !exists {
		return fmt.Errorf("volume %s not found in pool %s", volName, poolName)
	}

	if vol.Attached != "" {
		return fmt.Errorf("volume is attached to %s", vol.Attached)
	}

	pool := m.pools[poolName]
	switch pool.Type {
	case PoolDir:
		os.Remove(vol.Path)
	case PoolLVM:
		exec.Command("lvremove", "-f", fmt.Sprintf("%s/%s", poolName, volName)).Run()
	case PoolCeph:
		exec.Command("rbd", "rm", "--pool", poolName, volName).Run()
	case PoolZFS:
		exec.Command("zfs", "destroy", fmt.Sprintf("%s/%s", poolName, volName)).Run()
	}

	delete(m.vols, key)
	return nil
}

func (m *Manager) ResizeVolume(poolName, volName string, newSizeGB int) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	key := poolName + "/" + volName
	vol, exists := m.vols[key]
	if !exists {
		return fmt.Errorf("volume not found")
	}

	pool := m.pools[poolName]
	switch pool.Type {
	case PoolDir:
		cmd := exec.Command("qemu-img", "resize", vol.Path, fmt.Sprintf("%dG", newSizeGB))
		if out, err := cmd.CombinedOutput(); err != nil {
			return fmt.Errorf("resize: %s: %w", string(out), err)
		}
	case PoolLVM:
		cmd := exec.Command("lvresize", "-L", fmt.Sprintf("%dG", newSizeGB), fmt.Sprintf("%s/%s", poolName, volName))
		if out, err := cmd.CombinedOutput(); err != nil {
			return fmt.Errorf("lvresize: %s: %w", string(out), err)
		}
	}

	vol.SizeGB = newSizeGB
	return nil
}

func (m *Manager) CloneVolume(poolName, srcVol, dstVol string) (*Volume, error) {
	m.mu.Lock()
	defer m.mu.Unlock()

	srcKey := poolName + "/" + srcVol
	src, exists := m.vols[srcKey]
	if !exists {
		return nil, fmt.Errorf("source volume not found")
	}

	pool := m.pools[poolName]
	var dstPath string

	switch pool.Type {
	case PoolDir:
		dstPath = filepath.Join(pool.Path, dstVol+"."+src.Format)
		cmd := exec.Command("qemu-img", "create", "-f", src.Format, "-b", src.Path, "-F", src.Format, dstPath)
		if out, err := cmd.CombinedOutput(); err != nil {
			return nil, fmt.Errorf("clone: %s: %w", string(out), err)
		}
	case PoolCeph:
		// Ceph native cloning via snapshot
		snapName := "clone-" + dstVol
		exec.Command("rbd", "snap", "create", poolName+"/"+srcVol+"@"+snapName).Run()
		exec.Command("rbd", "snap", "protect", poolName+"/"+srcVol+"@"+snapName).Run()
		cmd := exec.Command("rbd", "clone", poolName+"/"+srcVol+"@"+snapName, poolName+"/"+dstVol)
		if out, err := cmd.CombinedOutput(); err != nil {
			return nil, fmt.Errorf("rbd clone: %s: %w", string(out), err)
		}
		dstPath = fmt.Sprintf("rbd:%s/%s", poolName, dstVol)
	case PoolZFS:
		srcDS := poolName + "/" + srcVol
		dstDS := poolName + "/" + dstVol
		snapName := srcDS + "@clone-" + dstVol
		exec.Command("zfs", "snapshot", snapName).Run()
		cmd := exec.Command("zfs", "clone", snapName, dstDS)
		if out, err := cmd.CombinedOutput(); err != nil {
			return nil, fmt.Errorf("zfs clone: %s: %w", string(out), err)
		}
		dstPath = "/dev/zvol/" + dstDS
	}

	dst := &Volume{
		Name:   dstVol,
		Pool:   poolName,
		Path:   dstPath,
		Format: src.Format,
		SizeGB: src.SizeGB,
	}
	m.vols[poolName+"/"+dstVol] = dst
	return dst, nil
}

func (m *Manager) ConvertFormat(poolName, volName, newFormat string) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	key := poolName + "/" + volName
	vol, exists := m.vols[key]
	if !exists {
		return fmt.Errorf("volume not found")
	}

	pool := m.pools[poolName]
	if pool.Type != PoolDir {
		return fmt.Errorf("format conversion only supported on dir pools")
	}

	newPath := strings.TrimSuffix(vol.Path, "."+vol.Format) + "." + newFormat
	cmd := exec.Command("qemu-img", "convert", "-f", vol.Format, "-O", newFormat, vol.Path, newPath)
	if out, err := cmd.CombinedOutput(); err != nil {
		return fmt.Errorf("convert: %s: %w", string(out), err)
	}

	os.Remove(vol.Path)
	vol.Path = newPath
	vol.Format = newFormat
	return nil
}

func (m *Manager) ListVolumes(poolName string) []*Volume {
	m.mu.Lock()
	defer m.mu.Unlock()

	var result []*Volume
	for _, v := range m.vols {
		if poolName == "" || v.Pool == poolName {
			result = append(result, v)
		}
	}
	return result
}
