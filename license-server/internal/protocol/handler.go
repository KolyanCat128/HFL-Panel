package protocol

import (
	"context"
	"encoding/binary"
	"encoding/json"
	"io"
	"net"
	"time"

	"github.com/KolyanCat128/HFL/license-server/internal/license"
	log "github.com/sirupsen/logrus"
)

/*
HFL Binary Protocol v1
======================

Request frame:
  [1 byte]  Version (0x01)
  [1 byte]  Command
  [4 bytes] Payload length (big-endian uint32)
  [N bytes] Payload (JSON)

Response frame:
  [1 byte]  Version (0x01)
  [1 byte]  Status (0x00=OK, 0x01=Error)
  [4 bytes] Payload length (big-endian uint32)
  [N bytes] Payload (JSON)

Commands:
  0x01 = VALIDATE   - Validate a license token
  0x02 = HEARTBEAT  - Node heartbeat (keeps license active)
  0x03 = INFO       - Get license info
  0x04 = CHECK_FEAT - Check if feature is licensed
  0x05 = RENEW      - Request license renewal
*/

const (
	ProtoVersion byte = 0x01

	CmdValidate  byte = 0x01
	CmdHeartbeat byte = 0x02
	CmdInfo      byte = 0x03
	CmdCheckFeat byte = 0x04
	CmdRenew     byte = 0x05

	StatusOK    byte = 0x00
	StatusError byte = 0x01

	MaxPayloadSize = 64 * 1024 // 64KB max payload
	ReadTimeout    = 30 * time.Second
	WriteTimeout   = 10 * time.Second
)

type Handler struct {
	licMgr *license.Manager
}

func NewHandler(licMgr *license.Manager) *Handler {
	return &Handler{licMgr: licMgr}
}

type ValidateRequest struct {
	Token string `json:"token"`
}

type HeartbeatRequest struct {
	Token  string `json:"token"`
	NodeID string `json:"node_id"`
	Uptime int64  `json:"uptime"`
	VMs    int    `json:"vms"`
}

type InfoRequest struct {
	Token string `json:"token"`
}

type CheckFeatureRequest struct {
	Token   string `json:"token"`
	Feature string `json:"feature"`
}

type RenewRequest struct {
	Token string `json:"token"`
}

func (h *Handler) HandleConnection(ctx context.Context, conn net.Conn) {
	defer conn.Close()

	remote := conn.RemoteAddr().String()
	log.Infof("Connection from %s", remote)

	for {
		select {
		case <-ctx.Done():
			return
		default:
		}

		conn.SetReadDeadline(time.Now().Add(ReadTimeout))

		// Read header: version(1) + command(1) + length(4)
		header := make([]byte, 6)
		if _, err := io.ReadFull(conn, header); err != nil {
			if err != io.EOF {
				log.Debugf("Read error from %s: %v", remote, err)
			}
			return
		}

		version := header[0]
		if version != ProtoVersion {
			h.sendError(conn, "unsupported protocol version")
			return
		}

		cmd := header[1]
		payloadLen := binary.BigEndian.Uint32(header[2:6])

		if payloadLen > MaxPayloadSize {
			h.sendError(conn, "payload too large")
			return
		}

		// Read payload
		payload := make([]byte, payloadLen)
		if payloadLen > 0 {
			if _, err := io.ReadFull(conn, payload); err != nil {
				log.Errorf("Payload read error from %s: %v", remote, err)
				return
			}
		}

		// Process command
		var response []byte
		var status byte

		switch cmd {
		case CmdValidate:
			response, status = h.handleValidate(payload)
		case CmdHeartbeat:
			response, status = h.handleHeartbeat(payload)
		case CmdInfo:
			response, status = h.handleInfo(payload)
		case CmdCheckFeat:
			response, status = h.handleCheckFeature(payload)
		case CmdRenew:
			response, status = h.handleRenew(payload)
		default:
			response = mustJSON(map[string]string{"error": "unknown command"})
			status = StatusError
		}

		// Send response
		conn.SetWriteDeadline(time.Now().Add(WriteTimeout))
		resp := make([]byte, 6+len(response))
		resp[0] = ProtoVersion
		resp[1] = status
		binary.BigEndian.PutUint32(resp[2:6], uint32(len(response)))
		copy(resp[6:], response)

		if _, err := conn.Write(resp); err != nil {
			log.Errorf("Write error to %s: %v", remote, err)
			return
		}
	}
}

func (h *Handler) handleValidate(payload []byte) ([]byte, byte) {
	var req ValidateRequest
	if err := json.Unmarshal(payload, &req); err != nil {
		return mustJSON(map[string]string{"error": "invalid request"}), StatusError
	}

	result := h.licMgr.Validate(req.Token)
	if !result.Valid {
		return mustJSON(result), StatusError
	}
	return mustJSON(result), StatusOK
}

func (h *Handler) handleHeartbeat(payload []byte) ([]byte, byte) {
	var req HeartbeatRequest
	if err := json.Unmarshal(payload, &req); err != nil {
		return mustJSON(map[string]string{"error": "invalid request"}), StatusError
	}

	result := h.licMgr.Validate(req.Token)
	if !result.Valid {
		return mustJSON(result), StatusError
	}

	log.Debugf("Heartbeat from node %s: uptime=%ds, vms=%d", req.NodeID, req.Uptime, req.VMs)
	return mustJSON(map[string]interface{}{
		"ack":        true,
		"server_time": time.Now().Unix(),
	}), StatusOK
}

func (h *Handler) handleInfo(payload []byte) ([]byte, byte) {
	var req InfoRequest
	if err := json.Unmarshal(payload, &req); err != nil {
		return mustJSON(map[string]string{"error": "invalid request"}), StatusError
	}

	result := h.licMgr.Validate(req.Token)
	return mustJSON(result), func() byte {
		if result.Valid {
			return StatusOK
		}
		return StatusError
	}()
}

func (h *Handler) handleCheckFeature(payload []byte) ([]byte, byte) {
	var req CheckFeatureRequest
	if err := json.Unmarshal(payload, &req); err != nil {
		return mustJSON(map[string]string{"error": "invalid request"}), StatusError
	}

	err := h.licMgr.CheckFeature(req.Token, req.Feature)
	if err != nil {
		return mustJSON(map[string]interface{}{
			"licensed": false,
			"error":    err.Error(),
		}), StatusError
	}

	return mustJSON(map[string]interface{}{
		"licensed": true,
		"feature":  req.Feature,
	}), StatusOK
}

func (h *Handler) handleRenew(payload []byte) ([]byte, byte) {
	var req RenewRequest
	if err := json.Unmarshal(payload, &req); err != nil {
		return mustJSON(map[string]string{"error": "invalid request"}), StatusError
	}

	result := h.licMgr.Validate(req.Token)
	if !result.Valid {
		return mustJSON(map[string]string{"error": "cannot renew: " + result.Error}), StatusError
	}

	// In a real scenario, this would check payment/subscription status
	return mustJSON(map[string]interface{}{
		"renewed":    false,
		"message":    "automatic renewal not available, contact admin",
		"license_id": result.LicenseID,
	}), StatusOK
}

func (h *Handler) sendError(conn net.Conn, msg string) {
	data := mustJSON(map[string]string{"error": msg})
	resp := make([]byte, 6+len(data))
	resp[0] = ProtoVersion
	resp[1] = StatusError
	binary.BigEndian.PutUint32(resp[2:6], uint32(len(data)))
	copy(resp[6:], data)
	conn.Write(resp)
}

func mustJSON(v interface{}) []byte {
	b, _ := json.Marshal(v)
	return b
}
