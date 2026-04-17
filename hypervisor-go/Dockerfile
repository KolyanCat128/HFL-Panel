FROM golang:1.22-alpine AS builder

RUN apk add --no-cache git gcc musl-dev

WORKDIR /build
COPY go.mod go.sum ./
RUN go mod download

COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o hfl-hypervisor ./cmd/hfl-hypervisor

FROM alpine:3.20
RUN apk add --no-cache qemu-system-x86_64 qemu-img iproute2 nftables bridge-utils
COPY --from=builder /build/hfl-hypervisor /usr/local/bin/

EXPOSE 4443
ENTRYPOINT ["hfl-hypervisor"]
