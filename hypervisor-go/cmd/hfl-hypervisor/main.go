package main

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	log "github.com/sirupsen/logrus"

	"github.com/KolyanCat128/HFL/hypervisor/internal/api"
	"github.com/KolyanCat128/HFL/hypervisor/internal/config"
	"github.com/KolyanCat128/HFL/hypervisor/internal/metrics"
	"github.com/KolyanCat128/HFL/hypervisor/internal/vm"
)

func main() {
	log.SetFormatter(&log.JSONFormatter{})
	log.SetLevel(log.InfoLevel)

	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("Failed to load config: %v", err)
	}

	log.WithFields(log.Fields{
		"port":      cfg.APIPort,
		"node_name": cfg.NodeName,
		"node_id":   cfg.NodeID,
	}).Info("Starting HFL Hypervisor Daemon")

	// Initialize core managers
	vmManager := vm.NewManager(cfg)
	metricsCollector := metrics.NewCollector(time.Minute, func() int {
		return len(vmManager.List())
	})
	metricsCollector.Start()

	// Build HTTP server
	server := api.NewServer(cfg, vmManager, metricsCollector)

	srv := &http.Server{
		Addr:         fmt.Sprintf(":%d", cfg.APIPort),
		Handler:      server.Router(),
		ReadTimeout:  30 * time.Second,
		WriteTimeout: 30 * time.Second,
		IdleTimeout:  120 * time.Second,
	}

	go func() {
		log.Infof("HFL Hypervisor listening on :%d", cfg.APIPort)
		if cfg.TLSEnabled {
			if err := srv.ListenAndServeTLS(cfg.TLSCert, cfg.TLSKey); err != nil && err != http.ErrServerClosed {
				log.Fatalf("TLS server error: %v", err)
			}
		} else {
			if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
				log.Fatalf("Server error: %v", err)
			}
		}
	}()

	// Start heartbeat to backend
	go startHeartbeat(cfg, metricsCollector)

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	log.Info("Shutting down HFL Hypervisor...")
	metricsCollector.Stop()

	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	if err := srv.Shutdown(ctx); err != nil {
		log.Errorf("Server forced to shutdown: %v", err)
	}

	log.Info("HFL Hypervisor stopped")
}

func startHeartbeat(cfg *config.Config, mc *metrics.Collector) {
	ticker := time.NewTicker(30 * time.Second)
	defer ticker.Stop()

	client := &http.Client{Timeout: 10 * time.Second}

	for range ticker.C {
		m := mc.Current()
		if m == nil {
			continue
		}
		url := fmt.Sprintf("%s/api/v1/monitoring/heartbeat", cfg.BackendURL)
		payload := map[string]interface{}{
			"node_id":   cfg.NodeID,
			"node_name": cfg.NodeName,
			"metrics":   m,
			"timestamp": time.Now().Unix(),
		}
		body, _ := json.Marshal(payload)
		resp, err := client.Post(url, "application/json", bytes.NewReader(body))
		if err != nil {
			log.WithError(err).Warn("Heartbeat failed")
			continue
		}
		resp.Body.Close()
	}
}
