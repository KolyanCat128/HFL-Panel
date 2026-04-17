package firewall

import (
	"fmt"
	"os/exec"
	"strconv"
	"strings"
	"sync"

	log "github.com/sirupsen/logrus"
)

type Protocol string

const (
	TCP  Protocol = "tcp"
	UDP  Protocol = "udp"
	ICMP Protocol = "icmp"
	ANY  Protocol = "any"
)

type Action string

const (
	Accept Action = "accept"
	Drop   Action = "drop"
	Reject Action = "reject"
	Log    Action = "log"
)

type Direction string

const (
	Inbound  Direction = "in"
	Outbound Direction = "out"
	Forward  Direction = "forward"
)

type Rule struct {
	ID        string    `json:"id"`
	Chain     string    `json:"chain"`
	Priority  int       `json:"priority"`
	Direction Direction `json:"direction"`
	Protocol  Protocol  `json:"protocol"`
	SrcIP     string    `json:"src_ip,omitempty"`
	DstIP     string    `json:"dst_ip,omitempty"`
	SrcPort   int       `json:"src_port,omitempty"`
	DstPort   int       `json:"dst_port,omitempty"`
	Action    Action    `json:"action"`
	Comment   string    `json:"comment,omitempty"`
	Enabled   bool      `json:"enabled"`
}

type Zone struct {
	Name       string   `json:"name"`
	Interfaces []string `json:"interfaces"`
	DefaultIn  Action   `json:"default_in"`
	DefaultOut Action   `json:"default_out"`
	Rules      []*Rule  `json:"rules"`
}

type Engine struct {
	mu    sync.Mutex
	zones map[string]*Zone
	rules map[string]*Rule
	table string
}

func NewEngine() *Engine {
	return &Engine{
		zones: make(map[string]*Zone),
		rules: make(map[string]*Rule),
		table: "hfl-firewall",
	}
}

func (e *Engine) Initialize() error {
	// Create nftables table and base chains
	cmds := []string{
		fmt.Sprintf("nft add table inet %s", e.table),
		fmt.Sprintf("nft add chain inet %s input { type filter hook input priority 0 ; policy drop ; }", e.table),
		fmt.Sprintf("nft add chain inet %s output { type filter hook output priority 0 ; policy accept ; }", e.table),
		fmt.Sprintf("nft add chain inet %s forward { type filter hook forward priority 0 ; policy drop ; }", e.table),
		// Allow established connections
		fmt.Sprintf("nft add rule inet %s input ct state established,related accept", e.table),
		fmt.Sprintf("nft add rule inet %s forward ct state established,related accept", e.table),
		// Allow loopback
		fmt.Sprintf("nft add rule inet %s input iifname lo accept", e.table),
	}

	for _, cmd := range cmds {
		parts := strings.Fields(cmd)
		if out, err := exec.Command(parts[0], parts[1:]...).CombinedOutput(); err != nil {
			if !strings.Contains(string(out), "exists") {
				log.WithError(err).WithField("cmd", cmd).Warn("nftables command failed")
			}
		}
	}

	log.Info("Firewall engine initialized")
	return nil
}

func (e *Engine) CreateZone(z Zone) error {
	e.mu.Lock()
	defer e.mu.Unlock()

	if _, exists := e.zones[z.Name]; exists {
		return fmt.Errorf("zone %s already exists", z.Name)
	}

	// Create nftables chain for zone
	chainIn := fmt.Sprintf("zone_%s_in", z.Name)
	chainOut := fmt.Sprintf("zone_%s_out", z.Name)

	exec.Command("nft", "add", "chain", "inet", e.table, chainIn).Run()
	exec.Command("nft", "add", "chain", "inet", e.table, chainOut).Run()

	// Wire interfaces to zone chains
	for _, iface := range z.Interfaces {
		exec.Command("nft", "add", "rule", "inet", e.table, "input",
			"iifname", iface, "jump", chainIn).Run()
		exec.Command("nft", "add", "rule", "inet", e.table, "output",
			"oifname", iface, "jump", chainOut).Run()
	}

	z.Rules = []*Rule{}
	e.zones[z.Name] = &z

	log.WithField("zone", z.Name).Info("Firewall zone created")
	return nil
}

func (e *Engine) DeleteZone(name string) error {
	e.mu.Lock()
	defer e.mu.Unlock()

	if _, exists := e.zones[name]; !exists {
		return fmt.Errorf("zone %s not found", name)
	}

	exec.Command("nft", "delete", "chain", "inet", e.table, fmt.Sprintf("zone_%s_in", name)).Run()
	exec.Command("nft", "delete", "chain", "inet", e.table, fmt.Sprintf("zone_%s_out", name)).Run()

	delete(e.zones, name)
	return nil
}

func (e *Engine) AddRule(r Rule) error {
	e.mu.Lock()
	defer e.mu.Unlock()

	if !r.Enabled {
		e.rules[r.ID] = &r
		return nil
	}

	chain := e.directionToChain(r.Direction)
	nftRule := e.buildNftRule(r, chain)

	parts := strings.Fields(nftRule)
	if out, err := exec.Command(parts[0], parts[1:]...).CombinedOutput(); err != nil {
		return fmt.Errorf("add rule: %s: %w", string(out), err)
	}

	e.rules[r.ID] = &r
	log.WithFields(log.Fields{
		"rule_id": r.ID,
		"action":  r.Action,
		"proto":   r.Protocol,
	}).Info("Firewall rule added")
	return nil
}

func (e *Engine) RemoveRule(ruleID string) error {
	e.mu.Lock()
	defer e.mu.Unlock()

	if _, exists := e.rules[ruleID]; !exists {
		return fmt.Errorf("rule %s not found", ruleID)
	}

	// In production, we'd track nftables handles and delete by handle
	delete(e.rules, ruleID)
	return nil
}

func (e *Engine) ListRules() []*Rule {
	e.mu.Lock()
	defer e.mu.Unlock()

	result := make([]*Rule, 0, len(e.rules))
	for _, r := range e.rules {
		result = append(result, r)
	}
	return result
}

func (e *Engine) ListZones() []*Zone {
	e.mu.Lock()
	defer e.mu.Unlock()

	result := make([]*Zone, 0, len(e.zones))
	for _, z := range e.zones {
		result = append(result, z)
	}
	return result
}

func (e *Engine) SetPortForward(srcPort int, dstIP string, dstPort int, proto Protocol) error {
	cmd := fmt.Sprintf("nft add rule inet %s forward %s dport %d dnat to %s:%d",
		e.table, proto, srcPort, dstIP, dstPort)
	parts := strings.Fields(cmd)
	if out, err := exec.Command(parts[0], parts[1:]...).CombinedOutput(); err != nil {
		return fmt.Errorf("port forward: %s: %w", string(out), err)
	}
	return nil
}

func (e *Engine) SetRateLimit(chain string, proto Protocol, port, ratePerSec int) error {
	cmd := fmt.Sprintf("nft add rule inet %s %s %s dport %d limit rate %d/second accept",
		e.table, chain, proto, port, ratePerSec)
	parts := strings.Fields(cmd)
	if out, err := exec.Command(parts[0], parts[1:]...).CombinedOutput(); err != nil {
		return fmt.Errorf("rate limit: %s: %w", string(out), err)
	}
	return nil
}

func (e *Engine) Flush() error {
	out, err := exec.Command("nft", "flush", "table", "inet", e.table).CombinedOutput()
	if err != nil {
		return fmt.Errorf("flush: %s: %w", string(out), err)
	}
	e.rules = make(map[string]*Rule)
	return e.Initialize()
}

func (e *Engine) Export() (string, error) {
	out, err := exec.Command("nft", "list", "table", "inet", e.table).CombinedOutput()
	if err != nil {
		return "", fmt.Errorf("export: %s: %w", string(out), err)
	}
	return string(out), nil
}

func (e *Engine) directionToChain(d Direction) string {
	switch d {
	case Inbound:
		return "input"
	case Outbound:
		return "output"
	case Forward:
		return "forward"
	default:
		return "input"
	}
}

func (e *Engine) buildNftRule(r Rule, chain string) string {
	parts := []string{"nft", "add", "rule", "inet", e.table, chain}

	if r.Protocol != ANY {
		parts = append(parts, "meta", "l4proto", string(r.Protocol))
	}
	if r.SrcIP != "" {
		parts = append(parts, "ip", "saddr", r.SrcIP)
	}
	if r.DstIP != "" {
		parts = append(parts, "ip", "daddr", r.DstIP)
	}
	if r.SrcPort > 0 {
		parts = append(parts, string(r.Protocol), "sport", strconv.Itoa(r.SrcPort))
	}
	if r.DstPort > 0 {
		parts = append(parts, string(r.Protocol), "dport", strconv.Itoa(r.DstPort))
	}
	if r.Comment != "" {
		parts = append(parts, "comment", `"`+r.Comment+`"`)
	}

	parts = append(parts, string(r.Action))

	return strings.Join(parts, " ")
}
