# OpenWrt 19.07.10 package Makefile for ZerBea/hcxdumptool (mips_24kc)
# Поддерживает профили 4/32 (минимальный, только libc) и 8/64 (опционально +libpcap и STATUSOUT)
# Параметры передаются через окружение или make-переменные:
#   HCX_VERSION=6.2.7 HCX_RELEASE=1 HCX_WITH_LIBPCAP=0 HCX_DISABLE_STATUSOUT=1 HCX_INCLUDE_WRAPPER=1

include $(TOPDIR)/rules.mk

HCX_VERSION ?= 6.2.7
HCX_RELEASE ?= 1
HCX_WITH_LIBPCAP ?= 0
HCX_DISABLE_STATUSOUT ?= 1
HCX_INCLUDE_WRAPPER ?= 1
HCX_STRIP_OPT ?= 1
HCX_GC_SECTIONS ?= 1

PKG_NAME:=hcxdumptool
PKG_VERSION:=$(HCX_VERSION)
PKG_RELEASE:=$(HCX_RELEASE)

PKG_SOURCE:=$(PKG_NAME)-$(PKG_VERSION).tar.gz
PKG_SOURCE_URL:=https://github.com/ZerBea/hcxdumptool/archive/refs/tags/$(PKG_VERSION).tar.gz?
PKG_HASH:=skip

PKG_MAINTAINER:=ZeroBeat <zerobeat@gmx.de>
PKG_LICENSE:=MIT
PKG_LICENSE_FILES:=license.txt

PKG_BUILD_PARALLEL:=1

include $(INCLUDE_DIR)/package.mk

# Все условные выражения (ifeq/else/endif) строго ВНЕ define..endef,
# иначе GNU Make передаёт их буквально в /bin/sh (syntax error -> exit code 2).

ifeq ($(HCX_WITH_LIBPCAP),1)
  HCX_DEPENDS:=+libopenssl +libpcap
  HCX_PCAP_PREPARE_CMD:=true
else
  HCX_DEPENDS:=+libopenssl
  HCX_PCAP_PREPARE_CMD:=$(SED) 's/-lpcap//g' $(PKG_BUILD_DIR)/Makefile
endif

ifeq ($(HCX_DISABLE_STATUSOUT),1)
  HCX_STATUSOUT_PREPARE_CMD:=$(SED) 's/-DSTATUSOUT//g' $(PKG_BUILD_DIR)/Makefile
else
  HCX_STATUSOUT_PREPARE_CMD:=true
endif

ifeq ($(HCX_INCLUDE_WRAPPER),1)
  HCX_INSTALL_WRAPPER_CMD:=$(INSTALL_BIN) ./files/hcx-capture.sh $(1)/usr/bin/hcx-capture
else
  HCX_INSTALL_WRAPPER_CMD:=true
endif

ifeq ($(HCX_STRIP_OPT),1)
  HCX_OPT_FLAG:=-Os
  HCX_STRIP_LDFLAG:=-s
else
  HCX_OPT_FLAG:=-O2
  HCX_STRIP_LDFLAG:=
endif

ifeq ($(HCX_GC_SECTIONS),1)
  HCX_GC_CFLAGS:=-ffunction-sections -fdata-sections
  HCX_GC_LDFLAGS:=-Wl,--gc-sections
else
  HCX_GC_CFLAGS:=
  HCX_GC_LDFLAGS:=
endif

define Package/hcxdumptool
  SECTION:=net
  CATEGORY:=Network
  SUBMENU:=Wireless
  TITLE:=Small tool to capture packets from wlan devices
  URL:=https://github.com/ZerBea/hcxdumptool
  DEPENDS:=$(HCX_DEPENDS)
endef

define Package/hcxdumptool/description
  Small tool to capture packets from wlan devices (PMKID and EAPOL).
  Built for OpenWrt 19.07.10 (mips_24kc, Linux 4.14).
  Supports both 4/32 and 8/64 TP-Link TL-WR740N class routers.
endef

define Build/Prepare
	$(call Build/Prepare/Default)
	$(HCX_STATUSOUT_PREPARE_CMD)
	$(HCX_PCAP_PREPARE_CMD)
endef

define Build/Compile
	$(MAKE) -C $(PKG_BUILD_DIR) \
		CC="$(TARGET_CC)" \
		CFLAGS="$(TARGET_CFLAGS) $(HCX_OPT_FLAG) $(HCX_GC_CFLAGS) -std=gnu99 -Wall" \
		LDFLAGS="$(TARGET_LDFLAGS) $(HCX_GC_LDFLAGS) $(HCX_STRIP_LDFLAG)" \
		PREFIX=/usr \
		hcxdumptool
endef

define Package/hcxdumptool/install
	$(INSTALL_DIR) $(1)/usr/bin
	$(INSTALL_BIN) $(PKG_BUILD_DIR)/hcxdumptool $(1)/usr/bin/hcxdumptool
	$(HCX_INSTALL_WRAPPER_CMD)
endef

$(eval $(call BuildPackage,hcxdumptool))
