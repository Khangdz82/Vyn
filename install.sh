#!/usr/bin/env bash
# Vyn Self-Hosted Multi-OS Native Toolchain Installer (Linux & macOS)
# Usage:
#   Local checkout : ./install.sh --local
#   Release install: curl -fsSL https://raw.githubusercontent.com/Khangdz82/Vyn/master/install.sh -o install.sh && bash install.sh
#   Uninstall      : ./install.sh --uninstall
set -eu
(set -o pipefail) 2>/dev/null && set -o pipefail

VYN_VERSION="${VYN_VERSION:-1.2.7}"
VYN_REPO="${VYN_REPO:-Khangdz82/Vyn}"
VYN_ROOT="${VYN_HOME:-${HOME}/.vyn}"
INSTALL_BIN="${VYN_ROOT}/bin"
INSTALL_STD="${VYN_ROOT}/std"
VYNC_BIN="${INSTALL_BIN}/vync"

# Strict validation of version & repo inputs (CWE-78 / CWE-22 defense)
if ! printf '%s' "${VYN_VERSION}" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+([-.][A-Za-z0-9]+)?$'; then
    echo "[-] Invalid VYN_VERSION format: ${VYN_VERSION}" >&2
    exit 1
fi
if ! printf '%s' "${VYN_REPO}" | grep -Eq '^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$' || printf '%s' "${VYN_REPO}" | grep -Fq '..'; then
    echo "[-] Invalid VYN_REPO format: ${VYN_REPO}" >&2
    exit 1
fi
# Strict validation of VYN_ROOT against shell metacharacters, PATH separator ':', leading '-', '..', & newlines (CWE-78/CWE-22)
if [ -z "${VYN_ROOT}" ] || printf '%s' "${VYN_ROOT}" | grep -Eq '["`$;:|&<>'\''\\[:cntrl:]]' || printf '%s' "${VYN_ROOT}" | grep -Fq '..'; then
    echo "[-] Invalid VYN_HOME path (contains disallowed characters): ${VYN_ROOT}" >&2
    exit 1
fi
case "${VYN_ROOT}" in
    -*)
        echo "[-] Invalid VYN_HOME path (cannot start with '-'): ${VYN_ROOT}" >&2
        exit 1
        ;;
esac

if [ "${1:-}" = "--uninstall" ]; then
    REAL_ROOT="${VYN_ROOT}"
    if [ -d "${VYN_ROOT}" ]; then
        REAL_ROOT="$(cd -P -- "${VYN_ROOT}" && pwd -P)"
    fi
    REAL_HOME="$(cd -P -- "${HOME}" && pwd -P)"
    case "${REAL_ROOT}" in
        ""|"/"|"."|".."|"${REAL_HOME}"|"${REAL_HOME}/"|"/usr"|"/usr/local"|"/bin"|"/etc"|"/var"|"/opt"|"/home"|"/Users")
            echo "[-] Refusing to remove unsafe VYN_HOME path: ${VYN_ROOT} (resolved: ${REAL_ROOT})" >&2
            exit 1
            ;;
    esac
    rm -rf -- "${VYN_ROOT}"
    PATH_EXPORT="export PATH=\"${INSTALL_BIN}:\$PATH\""
    for prof in "${HOME}/.bashrc" "${HOME}/.zshrc"; do
        if [ -f "${prof}" ] && grep -Fxq "${PATH_EXPORT}" "${prof}" 2>/dev/null; then
            if TMP_PROF="$(mktemp)"; then
                grep -Fxv "${PATH_EXPORT}" "${prof}" > "${TMP_PROF}" || true
                cat "${TMP_PROF}" > "${prof}" && echo "[+] Removed ${INSTALL_BIN} from PATH in ${prof}"
                rm -f -- "${TMP_PROF}"
            fi
        fi
    done
    echo "[+] Uninstalled Vyn from ${VYN_ROOT}"
    exit 0
fi

OS_NAME="$(uname -s)"
ARCH_NAME="$(uname -m)"
TARGET=""
case "${OS_NAME}-${ARCH_NAME}" in
    Linux-x86_64|Linux-amd64)    TARGET="linux-x64" ;;
    Linux-aarch64|Linux-arm64)   TARGET="linux-arm64" ;;
    Darwin-arm64|Darwin-aarch64) TARGET="macos-arm64" ;;
    Darwin-x86_64)               TARGET="macos-x64" ;;
    *)
        echo "[-] Unsupported platform: ${OS_NAME}-${ARCH_NAME}" >&2
        exit 1
        ;;
esac

echo "[*] Installing Vyn v${VYN_VERSION} (${TARGET}) to ${VYN_ROOT}..."
mkdir -p -- "${INSTALL_BIN}" "${INSTALL_STD}"

# Require explicit `--local` to install from CWD (prevents CWD binary hijack on curl|sh — CWE-426)
INSTALLED_LOCAL=0
if [ "${1:-}" = "--local" ]; then
    if [ -f "./bin/vync" ] && [ -d "./std" ]; then
        cp -- "./bin/vync" "${VYNC_BIN}"
        INSTALLED_LOCAL=1
    elif [ -f "./bin/vync-${TARGET}" ] && [ -d "./std" ]; then
        cp -- "./bin/vync-${TARGET}" "${VYNC_BIN}"
        INSTALLED_LOCAL=1
    else
        echo "[-] --local specified but ./bin/vync, ./bin/vync-${TARGET}, or ./std not found in current directory" >&2
        exit 1
    fi
fi

if [ "${INSTALLED_LOCAL}" = "1" ]; then
    rm -rf -- "${INSTALL_STD}"
    mkdir -p -- "${INSTALL_STD}"
    cp -R -- ./std/. "${INSTALL_STD}/"
    for f in VYN_LLM_SPEC.md vyn_mcp.json; do
        [ -f "./${f}" ] && cp -- "./${f}" "${VYN_ROOT}/"
    done
else
    TMP_DIR="$(mktemp -d)"
    trap 'rm -rf -- "${TMP_DIR}"' EXIT

    ARCHIVE="vyn-v${VYN_VERSION}-${TARGET}.tar.gz"
    BASE_URL="https://github.com/${VYN_REPO}/releases/download/v${VYN_VERSION}"
    ARCHIVE_URL="${BASE_URL}/${ARCHIVE}"
    SUMS_URL="${BASE_URL}/SHA256SUMS.txt"

    echo "[*] Downloading ${ARCHIVE_URL}..."
    if command -v curl >/dev/null 2>&1; then
        curl -fsSL --proto '=https' --tlsv1.2 --connect-timeout 20 --max-time 120 "${ARCHIVE_URL}" -o "${TMP_DIR}/${ARCHIVE}"
        curl -fsSL --proto '=https' --tlsv1.2 --connect-timeout 20 --max-time 60 "${SUMS_URL}" -o "${TMP_DIR}/SHA256SUMS.txt"
    elif command -v wget >/dev/null 2>&1; then
        wget -q --https-only --secure-protocol=TLSv1_2 --timeout=60 "${ARCHIVE_URL}" -O "${TMP_DIR}/${ARCHIVE}"
        wget -q --https-only --secure-protocol=TLSv1_2 --timeout=60 "${SUMS_URL}" -O "${TMP_DIR}/SHA256SUMS.txt"
    else
        echo "[-] Neither curl nor wget is available." >&2
        exit 1
    fi

    EXPECTED_SHA="$(tr -d '\r' < "${TMP_DIR}/SHA256SUMS.txt" | awk -v f="${ARCHIVE}" '$2 == f || $2 == ("*" f) { print tolower($1); exit }')"
    if [ -z "${EXPECTED_SHA}" ] || ! printf '%s' "${EXPECTED_SHA}" | grep -Eq '^[0-9a-f]{64}$'; then
        echo "[-] Valid SHA-256 checksum entry for ${ARCHIVE} not found in SHA256SUMS.txt; aborting." >&2
        exit 1
    fi
    if command -v sha256sum >/dev/null 2>&1; then
        ACTUAL_SHA="$(sha256sum "${TMP_DIR}/${ARCHIVE}" | awk '{ print tolower($1) }')"
    elif command -v shasum >/dev/null 2>&1; then
        ACTUAL_SHA="$(shasum -a 256 "${TMP_DIR}/${ARCHIVE}" | awk '{ print tolower($1) }')"
    else
        echo "[-] Neither sha256sum nor shasum found to verify download integrity." >&2
        exit 1
    fi
    if [ "${ACTUAL_SHA}" != "${EXPECTED_SHA}" ]; then
        echo "[-] SHA-256 mismatch for ${ARCHIVE}! Expected ${EXPECTED_SHA}, got ${ACTUAL_SHA}" >&2
        exit 1
    fi
    echo "[+] SHA-256 verified (${ACTUAL_SHA})"

    tar -xzf "${TMP_DIR}/${ARCHIVE}" -C "${TMP_DIR}"
    cp -- "${TMP_DIR}/bin/vync" "${VYNC_BIN}"
    rm -rf -- "${INSTALL_STD}"
    mkdir -p -- "${INSTALL_STD}"
    cp -R -- "${TMP_DIR}/std/." "${INSTALL_STD}/"
    for f in VYN_LLM_SPEC.md vyn_mcp.json; do
        [ -f "${TMP_DIR}/${f}" ] && cp -- "${TMP_DIR}/${f}" "${VYN_ROOT}/"
    done
fi

chmod +x -- "${VYNC_BIN}"

SHELL_PROFILE="${HOME}/.bashrc"
[ -f "${HOME}/.zshrc" ] && SHELL_PROFILE="${HOME}/.zshrc"
PATH_EXPORT="export PATH=\"${INSTALL_BIN}:\$PATH\""
IN_PATH=0
case ":${PATH}:" in
    *":${INSTALL_BIN}:"*) IN_PATH=1 ;;
esac
if [ "${IN_PATH}" = "0" ] && ! grep -Fxq "${PATH_EXPORT}" "${SHELL_PROFILE}" 2>/dev/null; then
    printf '\n%s\n' "${PATH_EXPORT}" >> "${SHELL_PROFILE}"
    echo "[+] Added ${INSTALL_BIN} to PATH in ${SHELL_PROFILE}"
fi

echo "[+] Installed Vyn v${VYN_VERSION} (${TARGET}) to ${VYN_ROOT}"
"${VYNC_BIN}" version
