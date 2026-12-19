# Minimal Vyn v1.2.7 Native Compiler Container (Zero LLVM, Zero GCC)
FROM debian:bookworm-slim

LABEL org.opencontainers.image.title="Vyn Programming Language"
LABEL org.opencontainers.image.description="Self-hosted multi-OS native systems language (.vyn) with Perceus 0-GC, capability security, and built-in MCP/LSP"
LABEL org.opencontainers.image.licenses="MIT"

ENV VYN_HOME=/opt/vyn
ENV PATH="${VYN_HOME}/bin:${PATH}"

WORKDIR /opt/vyn
COPY bin/vync-linux-x64 /opt/vyn/bin/vync
COPY std /opt/vyn/std
COPY VYN_LLM_SPEC.md vyn_mcp.json LICENSE /opt/vyn/

RUN chmod +x /opt/vyn/bin/vync && useradd -m -u 10001 vynuser && mkdir -p /workspace && chown vynuser:vynuser /workspace
USER vynuser
WORKDIR /workspace

ENTRYPOINT ["vync"]
CMD ["--help"]
