import * as path from "path";
import * as fs from "fs";
import * as os from "os";
import * as vscode from "vscode";
import {
  LanguageClient,
  LanguageClientOptions,
  ServerOptions,
} from "vscode-languageclient/node";

let client: LanguageClient | undefined;
let fileWatcher: vscode.FileSystemWatcher | undefined;

function resolveVyncBinary(): string {
  const config = vscode.workspace.getConfiguration("vyn");
  const inspected = config.inspect<string>("compilerPath");
  // Security (CWE-426): never honor workspace-level compilerPath or workspace bin/vync in untrusted workspaces
  const cfg = vscode.workspace.isTrusted
    ? (config.get<string>("compilerPath") || "vync")
    : (inspected?.globalValue || "vync");
  if (cfg !== "vync") return cfg;

  const folders = vscode.workspace.workspaceFolders;
  const binName = process.platform === "win32" ? "vync.exe" : "vync";
  if (vscode.workspace.isTrusted && folders && folders.length > 0) {
    const localWin = path.join(folders[0].uri.fsPath, "bin", binName);
    if (fs.existsSync(localWin)) return localWin;
    const localLinux = path.join(folders[0].uri.fsPath, "bin", "vync-linux-x64");
    if (process.platform === "linux" && process.arch === "x64" && fs.existsSync(localLinux)) return localLinux;
    const localLinuxArm = path.join(folders[0].uri.fsPath, "bin", "vync-linux-arm64");
    if (process.platform === "linux" && process.arch === "arm64" && fs.existsSync(localLinuxArm)) return localLinuxArm;
    const localMac = path.join(folders[0].uri.fsPath, "bin", "vync-macos-arm64");
    if (process.platform === "darwin" && process.arch === "arm64" && fs.existsSync(localMac)) return localMac;
    const localMacX64 = path.join(folders[0].uri.fsPath, "bin", "vync-macos-x64");
    if (process.platform === "darwin" && process.arch === "x64" && fs.existsSync(localMacX64)) return localMacX64;
  }

  const homeBin = path.join(os.homedir(), ".vyn", "bin", binName);
  if (fs.existsSync(homeBin)) return homeBin;
  return binName;
}

function runInTerminal(name: string, args: string[], filePath?: string): void {
  if (!vscode.workspace.isTrusted) {
    vscode.window.showWarningMessage("Vyn: Trust this workspace before running compiler commands.");
    return;
  }
  const vync = resolveVyncBinary();
  const folder = filePath
    ? vscode.workspace.getWorkspaceFolder(vscode.Uri.file(filePath))
    : vscode.workspace.workspaceFolders?.[0];
  const scope: vscode.WorkspaceFolder | vscode.TaskScope = folder ?? vscode.TaskScope.Global;
  const cwd = folder?.uri.fsPath ?? (filePath ? path.dirname(filePath) : undefined);
  const execOpts: vscode.ProcessExecutionOptions | undefined = cwd ? { cwd } : undefined;
  // Security (CWE-78): ProcessExecution passes argv[] directly with zero shell interpolation
  const task = new vscode.Task(
    { type: "vyn", task: name },
    scope,
    name,
    "vyn",
    new vscode.ProcessExecution(vync, args, execOpts)
  );
  task.presentationOptions = { reveal: vscode.TaskRevealKind.Always, panel: vscode.TaskPanelKind.Shared };
  void vscode.tasks.executeTask(task);
}

async function stopLsp(): Promise<void> {
  const prevWatcher = fileWatcher;
  fileWatcher = undefined;
  if (prevWatcher) {
    prevWatcher.dispose();
  }
  const prevClient = client;
  client = undefined;
  if (prevClient) {
    try {
      await prevClient.stop();
    } catch (err) {
      console.warn("Vyn LSP stop error:", err);
    }
  }
}

async function startLsp(): Promise<boolean> {
  const enabled = vscode.workspace.getConfiguration("vyn").get<boolean>("enableLsp", true);
  if (!enabled || !vscode.workspace.isTrusted || client) return false;

  const vync = resolveVyncBinary();
  const serverOptions: ServerOptions = {
    command: vync,
    args: ["lsp"],
  };
  const watcher = vscode.workspace.createFileSystemWatcher("**/*.vyn");
  const clientOptions: LanguageClientOptions = {
    documentSelector: [{ scheme: "file", language: "vyn" }],
    synchronize: {
      fileEvents: watcher,
    },
  };

  const nextClient = new LanguageClient("vynLsp", "Vyn Semantic Language Server", serverOptions, clientOptions);
  try {
    await nextClient.start();
    fileWatcher = watcher;
    client = nextClient;
    return true;
  } catch (err) {
    watcher.dispose();
    try {
      await nextClient.dispose();
    } catch (disposeErr) {
      console.warn("Vyn LSP dispose error:", disposeErr);
    }
    client = undefined;
    fileWatcher = undefined;
    const detail = err instanceof Error ? err.message : String(err);
    void vscode.window.showWarningMessage(
      `Vyn Language Server could not start ('${vync}'): ${detail}. Install vync or configure 'vyn.compilerPath'.`
    );
    return false;
  }
}

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  context.subscriptions.push(
    vscode.debug.registerDebugAdapterDescriptorFactory("vyn", {
      createDebugAdapterDescriptor(_session: vscode.DebugSession): vscode.ProviderResult<vscode.DebugAdapterDescriptor> {
        if (!vscode.workspace.isTrusted) {
          vscode.window.showWarningMessage("Vyn: Trust this workspace before launching the Omni-Debugger.");
          return undefined;
        }
        return new vscode.DebugAdapterExecutable(resolveVyncBinary(), ["dap"]);
      },
    }),
    vscode.commands.registerCommand("vyn.runFile", async () => {
      const ed = vscode.window.activeTextEditor;
      if (!ed || ed.document.uri.scheme !== "file") return;
      await ed.document.save();
      runInTerminal("Vyn Run", ["run", ed.document.fileName], ed.document.fileName);
    }),
    vscode.commands.registerCommand("vyn.debugFile", async () => {
      const ed = vscode.window.activeTextEditor;
      if (!ed || ed.document.uri.scheme !== "file") return;
      await ed.document.save();
      void vscode.debug.startDebugging(vscode.workspace.workspaceFolders?.[0], {
        type: "vyn",
        request: "launch",
        name: "Vyn: Debug Current File",
        program: ed.document.fileName,
        stopOnEntry: true,
      });
    }),
    vscode.commands.registerCommand("vyn.testFile", async () => {
      const ed = vscode.window.activeTextEditor;
      if (!ed || ed.document.uri.scheme !== "file") return;
      await ed.document.save();
      runInTerminal("Vyn Test", ["test", ed.document.fileName], ed.document.fileName);
    }),
    vscode.commands.registerCommand("vyn.checkFile", async () => {
      const ed = vscode.window.activeTextEditor;
      if (!ed || ed.document.uri.scheme !== "file") return;
      await ed.document.save();
      runInTerminal("Vyn Check", ["check", ed.document.fileName], ed.document.fileName);
    }),
    vscode.commands.registerCommand("vyn.auditWorkspace", () => {
      const ed = vscode.window.activeTextEditor;
      const activeFile = ed && ed.document.uri.scheme === "file" ? ed.document.fileName : undefined;
      runInTerminal("Vyn Audit", ["audit"], activeFile);
    }),
    vscode.commands.registerCommand("vyn.restartLsp", async () => {
      await stopLsp();
      const started = await startLsp();
      if (started) {
        vscode.window.showInformationMessage("Vyn Language Server restarted.");
      }
    }),
    vscode.workspace.onDidGrantWorkspaceTrust(() => {
      void startLsp();
    })
  );

  await startLsp();
}

export function deactivate(): Thenable<void> | undefined {
  return stopLsp();
}
