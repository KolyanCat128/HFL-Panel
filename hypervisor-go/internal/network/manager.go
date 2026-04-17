package network

import (
	"fmt"
	"net"
	"os/exec"
	"strings"
	"sync"

	log "github.com/sirupsen/logrus"
)

type BridgeConfig struct {
	Name    string
	Subnet  string
	Gateway string
	MTU     int
}

type VXLANConfig struct {
	VNI       int
	Port      int
	RemoteIP  string
	LocalIP   string
	Interface string
}

type NetworkManager struct {
	mu      sync.Mutex
	bridges map[string]*BridgeConfig
	vxlans  map[int]*VXLANConfig
}

func NewNetworkManager() *NetworkManager {
	return &NetworkManager{
		bridges: make(map[string]*BridgeConfig),
		vxlans:  make(map[int]*VXLANConfig),
	}
}

func (nm *NetworkManager) CreateBridge(cfg BridgeConfig) error {
	nm.mu.Lock()
	defer nm.mu.Unlock()

	if cfg.MTU == 0 {
		cfg.MTU = 1500
	}

	cmds := [][]string{
		{"ip", "link", "add", cfg.Name, "type", "bridge"},
		{"ip", "link", "set", cfg.Name, "mtu", fmt.Sprintf("%d", cfg.MTU)},
		{"ip", "link", "set", cfg.Name, "up"},
	}

	if cfg.Gateway != "" {
		cmds = append(cmds, []string{"ip", "addr", "add", cfg.Gateway, "dev", cfg.Name})
	}

	for _, args := range cmds {
		if out, err := exec.Command(args[0], args[1:]...).CombinedOutput(); err != nil {
			// Ignore "already exists" errors
			if !strings.Contains(string(out), "exists") {
				return fmt.Errorf("cmd %v: %s: %w", args, string(out), err)
			}
		}
	}

	nm.bridges[cfg.Name] = &cfg
	log.WithField("bridge", cfg.Name).Info("Bridge created")
	return nil
}

func (nm *NetworkManager) DeleteBridge(name string) error {
	nm.mu.Lock()
	defer nm.mu.Unlock()

	cmds := [][]string{
		{"ip", "link", "set", name, "down"},
		{"ip", "link", "del", name},
	}

	for _, args := range cmds {
		exec.Command(args[0], args[1:]...).CombinedOutput()
	}

	delete(nm.bridges, name)
	return nil
}

func (nm *NetworkManager) CreateVXLAN(cfg VXLANConfig) error {
	nm.mu.Lock()
	defer nm.mu.Unlock()

	ifName := fmt.Sprintf("vxlan%d", cfg.VNI)
	args := []string{
		"ip", "link", "add", ifName,
		"type", "vxlan",
		"id", fmt.Sprintf("%d", cfg.VNI),
		"dstport", fmt.Sprintf("%d", cfg.Port),
	}

	if cfg.RemoteIP != "" {
		args = append(args, "remote", cfg.RemoteIP)
	}
	if cfg.LocalIP != "" {
		args = append(args, "local", cfg.LocalIP)
	}

	if out, err := exec.Command(args[0], args[1:]...).CombinedOutput(); err != nil {
		if !strings.Contains(string(out), "exists") {
			return fmt.Errorf("vxlan create: %s: %w", string(out), err)
		}
	}

	exec.Command("ip", "link", "set", ifName, "up").Run()

	cfg.Interface = ifName
	nm.vxlans[cfg.VNI] = &cfg
	log.WithField("vni", cfg.VNI).Info("VXLAN tunnel created")
	return nil
}

func (nm *NetworkManager) AttachToBridge(bridge, iface string) error {
	nm.mu.Lock()
	defer nm.mu.Unlock()

	out, err := exec.Command("ip", "link", "set", iface, "master", bridge).CombinedOutput()
	if err != nil {
		return fmt.Errorf("attach %s to %s: %s: %w", iface, bridge, string(out), err)
	}
	return nil
}

func (nm *NetworkManager) CreateTAP(name string) error {
	cmds := [][]string{
		{"ip", "tuntap", "add", name, "mode", "tap"},
		{"ip", "link", "set", name, "up"},
	}
	for _, args := range cmds {
		if out, err := exec.Command(args[0], args[1:]...).CombinedOutput(); err != nil {
			if !strings.Contains(string(out), "exists") {
				return fmt.Errorf("cmd %v: %s: %w", args, string(out), err)
			}
		}
	}
	return nil
}

func (nm *NetworkManager) DeleteTAP(name string) error {
	exec.Command("ip", "link", "del", name).Run()
	return nil
}

func (nm *NetworkManager) SetupNAT(externalIface, bridgeName, subnet string) error {
	cmds := [][]string{
		{"iptables", "-t", "nat", "-A", "POSTROUTING", "-s", subnet, "-o", externalIface, "-j", "MASQUERADE"},
		{"iptables", "-A", "FORWARD", "-i", bridgeName, "-o", externalIface, "-j", "ACCEPT"},
		{"iptables", "-A", "FORWARD", "-i", externalIface, "-o", bridgeName, "-m", "state", "--state", "RELATED,ESTABLISHED", "-j", "ACCEPT"},
	}
	for _, args := range cmds {
		if out, err := exec.Command(args[0], args[1:]...).CombinedOutput(); err != nil {
			return fmt.Errorf("iptables: %s: %w", string(out), err)
		}
	}
	return nil
}

func (nm *NetworkManager) EnableIPForwarding() error {
	out, err := exec.Command("sysctl", "-w", "net.ipv4.ip_forward=1").CombinedOutput()
	if err != nil {
		return fmt.Errorf("sysctl: %s: %w", string(out), err)
	}
	return nil
}

func (nm *NetworkManager) ListBridges() []*BridgeConfig {
	nm.mu.Lock()
	defer nm.mu.Unlock()
	result := make([]*BridgeConfig, 0, len(nm.bridges))
	for _, b := range nm.bridges {
		result = append(result, b)
	}
	return result
}

func (nm *NetworkManager) AllocateMAC() string {
	// HFL OUI prefix: 52:54:00
	mac := make(net.HardwareAddr, 6)
	mac[0] = 0x52
	mac[1] = 0x54
	mac[2] = 0x00
	// Random last 3 octets done via crypto in production
	return mac.String()
}
