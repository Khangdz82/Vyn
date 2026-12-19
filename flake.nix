{
  description = "Vyn v1.2.7 — Self-hosted multi-OS native systems language (.vyn) with Perceus 0-GC, capability security, LSP & MCP";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
  };

  outputs = { self, nixpkgs }:
    let
      supportedSystems = [ "x86_64-linux" "aarch64-darwin" ];
      forAllSystems = nixpkgs.lib.genAttrs supportedSystems;
    in {
      packages = forAllSystems (system:
        let
          pkgs = nixpkgs.legacyPackages.${system};
          binSrc = if system == "x86_64-linux" then ./bin/vync-linux-x64 else ./bin/vync-macos-arm64;
        in {
          default = pkgs.stdenvNoCC.mkDerivation {
            pname = "vyn";
            version = "1.2.7";
            src = ./.;
            installPhase = ''
              mkdir -p $out/bin $out/std
              cp ${binSrc} $out/bin/vync
              chmod +x $out/bin/vync
              cp -r std/. $out/std/
              [ -f VYN_LLM_SPEC.md ] && cp VYN_LLM_SPEC.md $out/ || true
              [ -f vyn_mcp.json ] && cp vyn_mcp.json $out/ || true
            '';
          };
        });
    };
}
