package metrics

import (
	"os"
	"runtime"
	"sync"
	"time"

	"github.com/shirou/gopsutil/v5/cpu"
	"github.com/shirou/gopsutil/v5/disk"
	"github.com/shirou/gopsutil/v5/host"
	"github.com/shirou/gopsutil/v5/mem"
	"github.com/shirou/gopsutil/v5/net"
	log "github.com/sirupsen/logrus"
)

type NodeMetrics struct {
	Hostname    string    `json:"hostname"`
	Uptime      uint64    `json:"uptime"`
	OS          string    `json:"os"`
	Arch        string    `json:"arch"`
	CPUCores    int       `json:"cpu_cores"`
	CPUUsage    float64   `json:"cpu_usage"`
	MemTotal    uint64    `json:"mem_total"`
	MemUsed     uint64    `json:"mem_used"`
	MemFree     uint64    `json:"mem_free"`
	MemUsage    float64   `json:"mem_usage"`
	DiskTotal   uint64    `json:"disk_total"`
	DiskUsed    uint64    `json:"disk_used"`
	DiskFree    uint64    `json:"disk_free"`
	DiskUsage   float64   `json:"disk_usage"`
	NetBytesIn  uint64    `json:"net_bytes_in"`
	NetBytesOut uint64    `json:"net_bytes_out"`
	VMCount     int       `json:"vm_count"`
	CollectedAt time.Time `json:"collected_at"`
}

type Collector struct {
	mu             sync.RWMutex
	current        *NodeMetrics
	history        []*NodeMetrics
	maxHistorySize int
	interval       time.Duration
	stopCh         chan struct{}
	vmCountFunc    func() int
}

func NewCollector(interval time.Duration, vmCountFunc func() int) *Collector {
	return &Collector{
		history:        make([]*NodeMetrics, 0, 1440),
		maxHistorySize: 1440, // 24h at 1-min intervals
		interval:       interval,
		stopCh:         make(chan struct{}),
		vmCountFunc:    vmCountFunc,
	}
}

func (c *Collector) Start() {
	go c.collectLoop()
	log.WithField("interval", c.interval).Info("Metrics collector started")
}

func (c *Collector) Stop() {
	close(c.stopCh)
}

func (c *Collector) Current() *NodeMetrics {
	c.mu.RLock()
	defer c.mu.RUnlock()
	return c.current
}

func (c *Collector) History(limit int) []*NodeMetrics {
	c.mu.RLock()
	defer c.mu.RUnlock()

	if limit <= 0 || limit > len(c.history) {
		limit = len(c.history)
	}
	start := len(c.history) - limit
	if start < 0 {
		start = 0
	}
	result := make([]*NodeMetrics, limit)
	copy(result, c.history[start:])
	return result
}

func (c *Collector) collectLoop() {
	// Collect immediately on start
	c.collect()

	ticker := time.NewTicker(c.interval)
	defer ticker.Stop()

	for {
		select {
		case <-ticker.C:
			c.collect()
		case <-c.stopCh:
			return
		}
	}
}

func (c *Collector) collect() {
	m := &NodeMetrics{
		OS:          runtime.GOOS,
		Arch:        runtime.GOARCH,
		CPUCores:    runtime.NumCPU(),
		CollectedAt: time.Now(),
	}

	if hostname, err := os.Hostname(); err == nil {
		m.Hostname = hostname
	}

	if info, err := host.Info(); err == nil {
		m.Uptime = info.Uptime
	}

	// CPU
	if percents, err := cpu.Percent(time.Second, false); err == nil && len(percents) > 0 {
		m.CPUUsage = percents[0]
	}

	// Memory
	if v, err := mem.VirtualMemory(); err == nil {
		m.MemTotal = v.Total
		m.MemUsed = v.Used
		m.MemFree = v.Free
		m.MemUsage = v.UsedPercent
	}

	// Disk
	if d, err := disk.Usage("/"); err == nil {
		m.DiskTotal = d.Total
		m.DiskUsed = d.Used
		m.DiskFree = d.Free
		m.DiskUsage = d.UsedPercent
	}

	// Network
	if counters, err := net.IOCounters(false); err == nil && len(counters) > 0 {
		m.NetBytesIn = counters[0].BytesRecv
		m.NetBytesOut = counters[0].BytesSent
	}

	if c.vmCountFunc != nil {
		m.VMCount = c.vmCountFunc()
	}

	c.mu.Lock()
	c.current = m
	c.history = append(c.history, m)
	if len(c.history) > c.maxHistorySize {
		c.history = c.history[len(c.history)-c.maxHistorySize:]
	}
	c.mu.Unlock()
}
