# Template formula — release SHA-256 digests are injected automatically by `.github/workflows/release.yml`
# into `release_assets/vyn.rb` when publishing a tagged release.
class Vyn < Formula
  desc "Self-hosted Pythonic native systems language (.vyn) with Perceus 0-GC, capability security, LSP & MCP"
  homepage "https://github.com/Khangdz82/Vyn"
  version "1.2.7"
  license "MIT"

  on_macos do
    on_arm do
      url "https://github.com/Khangdz82/Vyn/releases/download/v1.2.7/vyn-v1.2.7-macos-arm64.tar.gz"
      sha256 "REPLACE_WITH_RELEASE_SHA256_MACOS_ARM64"
    end
    on_intel do
      url "https://github.com/Khangdz82/Vyn/releases/download/v1.2.7/vyn-v1.2.7-macos-x64.tar.gz"
      sha256 "REPLACE_WITH_RELEASE_SHA256_MACOS_X64"
    end
  end

  on_linux do
    on_intel do
      url "https://github.com/Khangdz82/Vyn/releases/download/v1.2.7/vyn-v1.2.7-linux-x64.tar.gz"
      sha256 "REPLACE_WITH_RELEASE_SHA256_LINUX_X64"
    end
    on_arm do
      url "https://github.com/Khangdz82/Vyn/releases/download/v1.2.7/vyn-v1.2.7-linux-arm64.tar.gz"
      sha256 "REPLACE_WITH_RELEASE_SHA256_LINUX_ARM64"
    end
  end

  def install
    (libexec/"bin").install "bin/vync"
    chmod 0755, libexec/"bin/vync"
    libexec.install "std"
    libexec.install "VYN_LLM_SPEC.md" if File.exist?("VYN_LLM_SPEC.md")
    libexec.install "vyn_mcp.json" if File.exist?("vyn_mcp.json")
    bin.write_exec_script libexec/"bin/vync"
  end

  test do
    assert_match "vync 1.2.7", shell_output("#{bin}/vync version")
    (testpath/"hello.vyn").write <<~EOS
      use std::str
      fn main() -> i32 {
          if str_len("vyn") == 3 { return 0 }
          return 1
      }
    EOS
    system bin/"vync", "check", testpath/"hello.vyn"
  end
end
