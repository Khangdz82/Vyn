# Template formula — release SHA-256 digests are injected automatically by `.github/workflows/release.yml`
# into `release_assets/vyn.rb` when publishing a tagged release.
class Vyn < Formula
  desc "Self-hosted Pythonic native systems language (.vyn) with Perceus 0-GC, capability security, LSP & MCP"
  homepage "https://github.com/Khangdz82/Vyn"
  version "1.2.5"
  license "MIT"

  on_macos do
    on_arm do
      url "https://github.com/Khangdz82/Vyn/releases/download/v1.2.5/vyn-v1.2.5-macos-arm64.tar.gz"
      sha256 "REPLACE_WITH_RELEASE_SHA256_MACOS_ARM64"
    end
  end

  on_linux do
    on_intel do
      url "https://github.com/Khangdz82/Vyn/releases/download/v1.2.5/vyn-v1.2.5-linux-x64.tar.gz"
      sha256 "REPLACE_WITH_RELEASE_SHA256_LINUX_X64"
    end
  end

  def install
    libexec.install "bin/vync", "std"
    chmod 0755, libexec/"vync"
    libexec.install "VYN_LLM_SPEC.md" if File.exist?("VYN_LLM_SPEC.md")
    libexec.install "vyn_mcp.json" if File.exist?("vyn_mcp.json")
    bin.install_symlink libexec/"vync"
  end

  test do
    assert_match "vync 1.2.5", shell_output("#{bin}/vync version")
  end
end
