# Build stage
FROM golang:latest AS builder

# Gerekli paketleri yükle
RUN apt-get update && apt-get install -y git

# Çalışma dizinini ayarla
WORKDIR /app

# Go modüllerini kopyala ve indir
COPY go.mod go.sum ./
RUN go mod download

# Kaynak kodları kopyala
COPY . .

# Linux AMD64 için derle (sunucuda çalışması için)
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -o pocketbase

# Final stage
FROM alpine:latest

# Gerekli SSL sertifikalarını yükle
RUN apk add --no-cache ca-certificates

WORKDIR /app

# Builder aşamasından derlenmiş uygulamayı kopyala
COPY --from=builder /app/pocketbase .

# Hooks dizinini kopyala
COPY hooks /app/hooks

# pb_data dizini için volume oluştur
VOLUME ["/app/pb_data"]

# 8090 portunu dışarı aç
EXPOSE 8090

# Uygulamayı çalıştır
CMD ["./pocketbase", "serve", "--http=0.0.0.0:8090"]