# Vyn Pulse v1.2.7 — HTML/CSS/JS vs Pure Vyn Native GPUI Parity Demo

Side-by-side recreation of the same complex 1360×820 realtime telemetry & cluster control desktop UI:

- **HTML5 + CSS3 + Vanilla JS Reference**: [`web_reference.html`](web_reference.html) (open in any browser; append `?theme=light` for Light Mode).
- **100% Pure Vyn Native GPUI Twin (Zero HTML / Zero CSS / Zero Browser)**: [`../gpui_parity_showcase.vyn`](../gpui_parity_showcase.vyn)

## Run the Native GPUI Twin

```powershell
# Interactive native Direct3D 11 + DirectWrite desktop window
.\bin\vync.exe run examples/gpui_parity_showcase.vyn

# Deterministic GPU screenshot (15 = Shadcn Dark, 14 = Shadcn Light)
.\bin\vync.exe run examples/gpui_parity_showcase.vyn -- --screenshot pulse_dark.bmp 15
.\bin\vync.exe run examples/gpui_parity_showcase.vyn -- --screenshot pulse_light.bmp 14
```
