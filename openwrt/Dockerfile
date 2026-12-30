# Docker-сборщик hcxdumptool для OpenWrt 19.07.10 (mips_24kc)
# Примеры запуска:
#   docker build -t openwrt-hcx-builder ./openwrt
#   docker run --rm -e PROFILE=4-32 -e OWRT_TARGET=ar71xx -v "$(pwd)/openwrt/out:/builder/out" openwrt-hcx-builder
#   docker run --rm -e PROFILE=8-64 -e OWRT_TARGET=ath79  -v "$(pwd)/openwrt/out:/builder/out" openwrt-hcx-builder

FROM debian:bullseye-slim

ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends \
    bison build-essential ca-certificates curl diffutils file flex gawk \
    gettext git libncurses5-dev libssl-dev patch python3 python3-distutils \
    rsync swig time unzip wget xz-utils zlib1g-dev \
 && (apt-get install -y --no-install-recommends python2.7 || true) \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /builder
COPY Makefile build.sh hcx-capture.sh ./
RUN chmod +x /builder/build.sh /builder/hcx-capture.sh

ENV OPENWRT_VER=19.07.10 \
    HCX_VERSION=6.2.7 \
    PKG_RELEASE=1 \
    PROFILE=4-32 \
    OWRT_TARGET=ar71xx

CMD ["/builder/build.sh"]
