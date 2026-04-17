package main

import (
	"context"
	"crypto/ed25519"
	"crypto/rand"
	"encoding/hex"
	"flag"
	"fmt"
	"net"
	"os"
	"os/signal"
	"syscall"

	"github.com/KolyanCat128/HFL/license-server/internal/license"
	"github.com/KolyanCat128/HFL/license-server/internal/protocol"
	"github.com/KolyanCat128/HFL/license-server/internal/store"
	log "github.com/sirupsen/logrus"
)

func main() {
	port := flag.Int("port", 4, "License server port (PRIVATE)")
	dbPath := flag.String("db", "licenses.db", "BoltDB database path")
	keyFile := flag.String("key", "hfl-license.key", "Ed25519 private key file")
	genKey := flag.Bool("genkey", false, "Generate new Ed25519 keypair")
	issueLicense := flag.String("issue", "", "Issue license for node ID")
	features := flag.String("features", "vm,gameserver,firewall,monitoring,billing,network,aurora", "Comma-separated features")
	maxNodes := flag.Int("max-nodes", 0, "Max nodes (0 = unlimited)")
	days := flag.Int("days", 365, "License validity in days")
	flag.Parse()

	log.SetFormatter(&log.TextFormatter{FullTimestamp: true})
	log.SetLevel(log.InfoLevel)

	// Generate key
	if *genKey {
		pub, priv, err := ed25519.GenerateKey(rand.Reader)
		if err != nil {
			log.Fatalf("Failed to generate key: %v", err)
		}
		if err := os.WriteFile(*keyFile, priv, 0600); err != nil {
			log.Fatalf("Failed to write private key: %v", err)
		}
		pubFile := *keyFile + ".pub"
		if err := os.WriteFile(pubFile, pub, 0644); err != nil {
			log.Fatalf("Failed to write public key: %v", err)
		}
		log.Infof("Generated Ed25519 keypair")
		log.Infof("Private: %s", *keyFile)
		log.Infof("Public:  %s", pubFile)
		log.Infof("Public key (hex): %s", hex.EncodeToString(pub))
		return
	}

	// Load key
	privKeyBytes, err := os.ReadFile(*keyFile)
	if err != nil {
		log.Fatalf("Failed to read key file %s (use --genkey to generate): %v", *keyFile, err)
	}
	privKey := ed25519.PrivateKey(privKeyBytes)
	pubKey := privKey.Public().(ed25519.PublicKey)
	log.Infof("Loaded Ed25519 public key: %s", hex.EncodeToString(pubKey))

	// Open store
	db, err := store.Open(*dbPath)
	if err != nil {
		log.Fatalf("Failed to open database: %v", err)
	}
	defer db.Close()

	licMgr := license.NewManager(privKey, pubKey, db)

	// Issue license via CLI
	if *issueLicense != "" {
		lic, err := licMgr.Issue(*issueLicense, *features, *maxNodes, *days)
		if err != nil {
			log.Fatalf("Failed to issue license: %v", err)
		}
		fmt.Printf("License issued:\n")
		fmt.Printf("  ID:       %s\n", lic.ID)
		fmt.Printf("  Node:     %s\n", lic.NodeID)
		fmt.Printf("  Features: %s\n", lic.Features)
		fmt.Printf("  MaxNodes: %d\n", lic.MaxNodes)
		fmt.Printf("  Expires:  %s\n", lic.ExpiresAt.Format("2006-01-02 15:04:05"))
		fmt.Printf("  Token:    %s\n", lic.Token)
		return
	}

	// Start TCP server on custom port
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()

	addr := fmt.Sprintf(":%d", *port)
	listener, err := net.Listen("tcp", addr)
	if err != nil {
		log.Fatalf("Failed to listen on %s: %v", addr, err)
	}
	defer listener.Close()

	log.Infof("HFL License Server started on port %d (PRIVATE)", *port)
	log.Infof("Protocol: HFL Binary Protocol v1")

	handler := protocol.NewHandler(licMgr)

	go func() {
		for {
			conn, err := listener.Accept()
			if err != nil {
				select {
				case <-ctx.Done():
					return
				default:
					log.Errorf("Accept error: %v", err)
					continue
				}
			}
			go handler.HandleConnection(ctx, conn)
		}
	}()

	// Graceful shutdown
	sigCh := make(chan os.Signal, 1)
	signal.Notify(sigCh, syscall.SIGINT, syscall.SIGTERM)
	<-sigCh

	log.Info("Shutting down license server...")
	cancel()
}
