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
    if (process.platform === "linux" && fs.existsSync(localLinux)) return localLinux;
    const localMac = path.join(folders[0].uri.fsPath, "bin", "vync-macos-arm64");
    if (process.platform === "darwin" && fs.existsSync(localMac)) return localMac;
  }

  const homeBin = path.join(os.homedir(), ".vyn", "bin", binName);
  if (fs.existsSync(homeBin)) return homeBin;
  return binName;
}

function runInTerminal(name: string, args: string[]): void {
  if (!vscode.workspace.isTrusted) {
    vscode.window.showWarningMessage("Vyn: Trust this workspace before running compiler commands.");
    return;
  }
  const vync = resolveVyncBinary();
  // Security (CWE-78): ProcessExecution passes argv[] directly with zero shell interpolation
  const task = new vscode.Task(
    { type: "vyn", task: name },
    vscode.TaskScope.Workspace,
    name,
    "vyn",
    new vscode.ProcessExecution(vync, args)
  );
  task.presentationOptions = { reveal: vscode.TaskRevealKind.Always, panel: vscode.TaskPanelKind.Shared };
  void vscode.tasks.executeTask(task);
}

async function startLsp(context: vscode.ExtensionContext): Promise<void> {
  const enabled = vscode.workspace.getConfiguration("vyn").get<boolean>("enableLsp", true);
  if (!enabled || !vscode.workspace.isTrusted) return;

  const vync = resolveVyncBinary();
  const serverOptions: ServerOptions = {
    command: vync,
    args: ["lsp"],
  };
  const clientOptions: LanguageClientOptions = {
    documentSelector: [{ scheme: "file", language: "vyn" }],
    synchronize: {
      fileEvents: vscode.workspace.createFileSystemWatcher("**/*.vyn"),
    },
  };

  client = new LanguageClient("vynLsp", "Vyn Semantic Language Server", serverOptions, clientOptions);
  await client.start();
  context.subscriptions.push(client);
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
    vscode.commands.registerCommand("vyn.runFile", () => {
      const ed = vscode.window.activeTextEditor;
      if (!ed) return;
      ed.document.save();
      runInTerminal("Vyn Run", ["run", ed.document.fileName]);
    }),
    vscode.commands.registerCommand("vyn.debugFile", () => {
      const ed = vscode.window.activeTextEditor;
      if (!ed) return;
      ed.document.save();
      void vscode.debug.startDebugging(vscode.workspace.workspaceFolders?.[0], {
        type: "vyn",
        request: "launch",
        name: "Vyn: Debug Current File",
        program: ed.document.fileName,
        stopOnEntry: true,
      });
    }),
    vscode.commands.registerCommand("vyn.testFile", () => {
      const ed = vscode.window.activeTextEditor;
      if (!ed) return;
      ed.document.save();
      runInTerminal("Vyn Test", ["test", ed.document.fileName]);
    }),
    vscode.commands.registerCommand("vyn.checkFile", () => {
      const ed = vscode.window.activeTextEditor;
      if (!ed) return;
      ed.document.save();
      runInTerminal("Vyn Check", ["check", ed.document.fileName]);
    }),
    vscode.commands.registerCommand("vyn.auditWorkspace", () => {
      runInTerminal("Vyn Audit", ["audit"]);
    }),
    vscode.commands.registerCommand("vyn.restartLsp", async () => {
      if (client) {
        await client.stop();
        client = undefined;
      }
      await startLsp(context);
      vscode.window.showInformationMessage("Vyn Language Server restarted.");
    })
  );

  await startLsp(context);
}

export function deactivate(): Thenable<void> | undefined {
  return client ? client.stop() : undefined;
}
