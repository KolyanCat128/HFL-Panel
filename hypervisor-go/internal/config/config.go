package config

import (
	"os"
	"strconv"
)

type Config struct {
	APIPort    int
	NodeName   string
	NodeID     string
	BackendURL string
	DataDir    string

	// QEMU
	QemuBinary    string
	QemuImgBinary string
	EnableKVM     bool

	// Network
	BridgeName string
	VXLANPort  int

	// Storage
	StorageDir string
	ISODir     string

	// TLS
	TLSEnabled bool
	TLSCert    string
	TLSKey     string
}

func Load() (*Config, error) {
	cfg := &Config{
		APIPort:       getEnvInt("HFL_API_PORT", 4443),
		NodeName:      getEnv("HFL_NODE_NAME", "node-1"),
		NodeID:        getEnv("HFL_NODE_ID", ""),
		BackendURL:    getEnv("HFL_BACKEND_URL", "http://localhost:8080"),
		DataDir:       getEnv("HFL_DATA_DIR", "/var/lib/hfl"),
		QemuBinary:    getEnv("HFL_QEMU_BIN", "/usr/bin/qemu-system-x86_64"),
		QemuImgBinary: getEnv("HFL_QEMU_IMG_BIN", "/usr/bin/qemu-img"),
		EnableKVM:     getEnvBool("HFL_ENABLE_KVM", true),
		BridgeName:    getEnv("HFL_BRIDGE_NAME", "hfl-br0"),
		VXLANPort:     getEnvInt("HFL_VXLAN_PORT", 4789),
		StorageDir:    getEnv("HFL_STORAGE_DIR", "/var/lib/hfl/storage"),
		ISODir:        getEnv("HFL_ISO_DIR", "/var/lib/hfl/iso"),
		TLSEnabled:    getEnvBool("HFL_TLS_ENABLED", false),
		TLSCert:       getEnv("HFL_TLS_CERT", ""),
		TLSKey:        getEnv("HFL_TLS_KEY", ""),
	}

	// Create directories
	for _, dir := range []string{cfg.DataDir, cfg.StorageDir, cfg.ISODir} {
		os.MkdirAll(dir, 0755)
	}

	return cfg, nil
}

func getEnv(key, defaultVal string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return defaultVal
}

func getEnvInt(key string, defaultVal int) int {
	if val := os.Getenv(key); val != "" {
		if i, err := strconv.Atoi(val); err == nil {
			return i
		}
	}
	return defaultVal
}

func getEnvBool(key string, defaultVal bool) bool {
	if val := os.Getenv(key); val != "" {
		if b, err := strconv.ParseBool(val); err == nil {
			return b
		}
	}
	return defaultVal
}
