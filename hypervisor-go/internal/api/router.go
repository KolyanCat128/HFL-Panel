package api

import (
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	log "github.com/sirupsen/logrus"

	"github.com/KolyanCat128/HFL/hypervisor/internal/config"
	"github.com/KolyanCat128/HFL/hypervisor/internal/metrics"
	"github.com/KolyanCat128/HFL/hypervisor/internal/vm"
)

type Server struct {
	cfg       *config.Config
	vmMgr     *vm.Manager
	collector *metrics.Collector
	router    *gin.Engine
}

func NewServer(cfg *config.Config, vmMgr *vm.Manager, collector *metrics.Collector) *Server {
	gin.SetMode(gin.ReleaseMode)
	r := gin.New()
	r.Use(gin.Recovery())
	r.Use(requestLogger())

	s := &Server{
		cfg:       cfg,
		vmMgr:     vmMgr,
		collector: collector,
		router:    r,
	}

	s.registerRoutes()
	return s
}

func (s *Server) Router() *gin.Engine {
	return s.router
}

func (s *Server) registerRoutes() {
	api := s.router.Group("/api/v1")
	{
		api.GET("/health", s.health)
		api.GET("/info", s.nodeInfo)

		vms := api.Group("/vms")
		{
			vms.GET("", s.listVMs)
			vms.POST("", s.createVM)
			vms.GET("/:id", s.getVM)
			vms.DELETE("/:id", s.deleteVM)
			vms.POST("/:id/start", s.startVM)
			vms.POST("/:id/stop", s.stopVM)
			vms.POST("/:id/force-stop", s.forceStopVM)
			vms.POST("/:id/pause", s.pauseVM)
			vms.POST("/:id/resume", s.resumeVM)
			vms.PUT("/:id/resize", s.resizeVM)
			vms.PUT("/:id/resize-disk", s.resizeDisk)
			vms.POST("/:id/migrate", s.migrateVM)
			vms.GET("/:id/console", s.getConsole)

			// Snapshots
			vms.GET("/:id/snapshots", s.listSnapshots)
			vms.POST("/:id/snapshots", s.createSnapshot)
			vms.POST("/:id/snapshots/:snapId/revert", s.revertSnapshot)
			vms.DELETE("/:id/snapshots/:snapId", s.deleteSnapshot)
		}

		met := api.Group("/metrics")
		{
			met.GET("/current", s.currentMetrics)
			met.GET("/history", s.historyMetrics)
		}
	}
}

// --- Handlers ---

func (s *Server) health(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"status":    "ok",
		"timestamp": time.Now().Unix(),
		"node_name": s.cfg.NodeName,
	})
}

func (s *Server) nodeInfo(c *gin.Context) {
	m := s.collector.Current()
	c.JSON(http.StatusOK, gin.H{
		"node_name": s.cfg.NodeName,
		"node_id":   s.cfg.NodeID,
		"metrics":   m,
	})
}

func (s *Server) listVMs(c *gin.Context) {
	vms := s.vmMgr.List()
	c.JSON(http.StatusOK, gin.H{
		"vms":   vms,
		"total": len(vms),
	})
}

func (s *Server) createVM(c *gin.Context) {
	var req vm.VMConfig
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	created, err := s.vmMgr.Create(req)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, created)
}

func (s *Server) getVM(c *gin.Context) {
	v, err := s.vmMgr.Get(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, v)
}

func (s *Server) deleteVM(c *gin.Context) {
	if err := s.vmMgr.Delete(c.Param("id")); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": "deleted"})
}

func (s *Server) startVM(c *gin.Context) {
	if err := s.vmMgr.Start(c.Param("id")); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": "started"})
}

func (s *Server) stopVM(c *gin.Context) {
	if err := s.vmMgr.Stop(c.Param("id")); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": "stopped"})
}

func (s *Server) forceStopVM(c *gin.Context) {
	if err := s.vmMgr.ForceStop(c.Param("id")); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": "force-stopped"})
}

func (s *Server) pauseVM(c *gin.Context) {
	if err := s.vmMgr.Pause(c.Param("id")); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": "paused"})
}

func (s *Server) resumeVM(c *gin.Context) {
	if err := s.vmMgr.Resume(c.Param("id")); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": "resumed"})
}

func (s *Server) resizeVM(c *gin.Context) {
	var req struct {
		CPUs     int `json:"cpus"`
		MemoryMB int `json:"memory_mb"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := s.vmMgr.Resize(c.Param("id"), req.CPUs, req.MemoryMB); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": "resized"})
}

func (s *Server) resizeDisk(c *gin.Context) {
	var req struct {
		SizeGB int `json:"size_gb"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := s.vmMgr.ResizeDisk(c.Param("id"), req.SizeGB); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": "disk_resized"})
}

func (s *Server) migrateVM(c *gin.Context) {
	var req struct {
		TargetHost    string `json:"target_host"`
		LiveMigration bool   `json:"live_migration"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := s.vmMgr.Migrate(c.Request.Context(), c.Param("id"), req.TargetHost, req.LiveMigration); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": "migrating"})
}

func (s *Server) getConsole(c *gin.Context) {
	url, err := s.vmMgr.GetConsoleURL(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"console_url": url})
}

func (s *Server) listSnapshots(c *gin.Context) {
	snaps, err := s.vmMgr.ListSnapshots(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"snapshots": snaps})
}

func (s *Server) createSnapshot(c *gin.Context) {
	var req struct {
		Name string `json:"name" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	snap, err := s.vmMgr.CreateSnapshot(c.Param("id"), req.Name)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, snap)
}

func (s *Server) revertSnapshot(c *gin.Context) {
	if err := s.vmMgr.RevertSnapshot(c.Param("id"), c.Param("snapId")); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": "reverted"})
}

func (s *Server) deleteSnapshot(c *gin.Context) {
	if err := s.vmMgr.DeleteSnapshot(c.Param("id"), c.Param("snapId")); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": "deleted"})
}

func (s *Server) currentMetrics(c *gin.Context) {
	m := s.collector.Current()
	if m == nil {
		c.JSON(http.StatusServiceUnavailable, gin.H{"error": "metrics not yet collected"})
		return
	}
	c.JSON(http.StatusOK, m)
}

func (s *Server) historyMetrics(c *gin.Context) {
	limit := 60 // default 1 hour
	if l := c.Query("limit"); l != "" {
		if v, err := strconv.Atoi(l); err == nil && v > 0 {
			limit = v
		}
	}
	c.JSON(http.StatusOK, gin.H{
		"metrics": s.collector.History(limit),
	})
}

// --- Middleware ---

func requestLogger() gin.HandlerFunc {
	return func(c *gin.Context) {
		start := time.Now()
		c.Next()
		latency := time.Since(start)

		log.WithFields(log.Fields{
			"status":  c.Writer.Status(),
			"method":  c.Request.Method,
			"path":    c.Request.URL.Path,
			"latency": latency,
			"ip":      c.ClientIP(),
		}).Info("request")
	}
}
