package license

import (
	"crypto/ed25519"
	"crypto/rand"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/KolyanCat128/HFL/license-server/internal/store"
	"github.com/google/uuid"
)

type License struct {
	ID        string    `json:"id"`
	NodeID    string    `json:"node_id"`
	Features  string    `json:"features"`
	MaxNodes  int       `json:"max_nodes"`
	IssuedAt  time.Time `json:"issued_at"`
	ExpiresAt time.Time `json:"expires_at"`
	Token     string    `json:"token"`
	Revoked   bool      `json:"revoked"`
}

type LicensePayload struct {
	ID        string `json:"id"`
	NodeID    string `json:"nid"`
	Features  string `json:"ft"`
	MaxNodes  int    `json:"mn"`
	IssuedAt  int64  `json:"iat"`
	ExpiresAt int64  `json:"exp"`
}

type ValidationResult struct {
	Valid       bool     `json:"valid"`
	LicenseID   string   `json:"license_id"`
	Features    []string `json:"features"`
	MaxNodes    int      `json:"max_nodes"`
	ExpiresAt   int64    `json:"expires_at"`
	Error       string   `json:"error,omitempty"`
}

type Manager struct {
	privKey ed25519.PrivateKey
	pubKey  ed25519.PublicKey
	store   *store.Store
}

func NewManager(privKey ed25519.PrivateKey, pubKey ed25519.PublicKey, s *store.Store) *Manager {
	return &Manager{privKey: privKey, pubKey: pubKey, store: s}
}

func (m *Manager) Issue(nodeID, features string, maxNodes, days int) (*License, error) {
	id := uuid.New().String()
	now := time.Now().UTC()
	expires := now.AddDate(0, 0, days)

	payload := LicensePayload{
		ID:        id,
		NodeID:    nodeID,
		Features:  features,
		MaxNodes:  maxNodes,
		IssuedAt:  now.Unix(),
		ExpiresAt: expires.Unix(),
	}

	payloadBytes, err := json.Marshal(payload)
	if err != nil {
		return nil, fmt.Errorf("marshal payload: %w", err)
	}

	// Sign with Ed25519
	signature := ed25519.Sign(m.privKey, payloadBytes)

	// Token format: base64(payload).base64(signature)
	token := base64.RawURLEncoding.EncodeToString(payloadBytes) + "." +
		base64.RawURLEncoding.EncodeToString(signature)

	// Add some entropy for uniqueness
	nonce := make([]byte, 8)
	if _, err := rand.Read(nonce); err != nil {
		return nil, fmt.Errorf("generate nonce: %w", err)
	}

	lic := &License{
		ID:        id,
		NodeID:    nodeID,
		Features:  features,
		MaxNodes:  maxNodes,
		IssuedAt:  now,
		ExpiresAt: expires,
		Token:     token,
		Revoked:   false,
	}

	if err := m.store.SaveLicense(lic.ID, mustJSON(lic)); err != nil {
		return nil, fmt.Errorf("store license: %w", err)
	}

	return lic, nil
}

func (m *Manager) Validate(token string) *ValidationResult {
	parts := strings.SplitN(token, ".", 2)
	if len(parts) != 2 {
		return &ValidationResult{Valid: false, Error: "invalid token format"}
	}

	payloadBytes, err := base64.RawURLEncoding.DecodeString(parts[0])
	if err != nil {
		return &ValidationResult{Valid: false, Error: "invalid payload encoding"}
	}

	sigBytes, err := base64.RawURLEncoding.DecodeString(parts[1])
	if err != nil {
		return &ValidationResult{Valid: false, Error: "invalid signature encoding"}
	}

	// Verify Ed25519 signature
	if !ed25519.Verify(m.pubKey, payloadBytes, sigBytes) {
		return &ValidationResult{Valid: false, Error: "invalid signature"}
	}

	var payload LicensePayload
	if err := json.Unmarshal(payloadBytes, &payload); err != nil {
		return &ValidationResult{Valid: false, Error: "invalid payload"}
	}

	// Check expiration
	if time.Now().Unix() > payload.ExpiresAt {
		return &ValidationResult{Valid: false, LicenseID: payload.ID, Error: "license expired"}
	}

	// Check revocation
	stored, err := m.store.GetLicense(payload.ID)
	if err == nil && stored != nil {
		var lic License
		if json.Unmarshal(stored, &lic) == nil && lic.Revoked {
			return &ValidationResult{Valid: false, LicenseID: payload.ID, Error: "license revoked"}
		}
	}

	features := strings.Split(payload.Features, ",")
	return &ValidationResult{
		Valid:     true,
		LicenseID: payload.ID,
		Features:  features,
		MaxNodes:  payload.MaxNodes,
		ExpiresAt: payload.ExpiresAt,
	}
}

func (m *Manager) Revoke(licenseID string) error {
	stored, err := m.store.GetLicense(licenseID)
	if err != nil {
		return fmt.Errorf("license not found: %w", err)
	}

	var lic License
	if err := json.Unmarshal(stored, &lic); err != nil {
		return fmt.Errorf("unmarshal license: %w", err)
	}

	lic.Revoked = true
	return m.store.SaveLicense(licenseID, mustJSON(&lic))
}

func (m *Manager) ListActive() ([]*License, error) {
	all, err := m.store.ListLicenses()
	if err != nil {
		return nil, err
	}

	var active []*License
	now := time.Now()
	for _, data := range all {
		var lic License
		if json.Unmarshal(data, &lic) == nil && !lic.Revoked && lic.ExpiresAt.After(now) {
			active = append(active, &lic)
		}
	}
	return active, nil
}

func (m *Manager) CheckFeature(token, feature string) error {
	result := m.Validate(token)
	if !result.Valid {
		return errors.New(result.Error)
	}
	for _, f := range result.Features {
		if strings.TrimSpace(f) == feature {
			return nil
		}
	}
	return fmt.Errorf("feature '%s' not licensed", feature)
}

func mustJSON(v interface{}) []byte {
	b, _ := json.Marshal(v)
	return b
}
