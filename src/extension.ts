// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from 'vscode';

// 聊天消息类型
interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

// This method is called when your extension is activated
// Your extension is activated the very first time the command is executed
export function activate(context: vscode.ExtensionContext) {
	// 初始化对话历史（从存储中读取，避免丢失）
	let chatHistory: ChatMessage[] = context.globalState.get('chatHistory', []);

	// 注册 Webview 视图提供者（侧边栏）
	const chatViewProvider = new class implements vscode.WebviewViewProvider {
		private _view?: vscode.WebviewView;

		constructor(private readonly _extensionUri: vscode.Uri) {}

		// 当视图被创建时调用
		resolveWebviewView(webviewView: vscode.WebviewView) {
			this._view = webviewView;

			// 配置 Webview（允许加载本地资源、脚本）
			webviewView.webview.options = {
				enableScripts: true,
				localResourceRoots: [this._extensionUri]
			};

			// 设置初始 HTML
      		webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);

			// 监听前端发送的消息（如用户输入）
			webviewView.webview.onDidReceiveMessage(async (data) => {
				switch (data.type) {
					case 'sendMessage': {
						const userMessage: ChatMessage = {
						role: 'user',
						content: data.content,
						timestamp: Date.now()
						};
						// 更新历史并保存
						chatHistory.push(userMessage);
						context.globalState.update('chatHistory', chatHistory);
						// 刷新 UI
						this._updateChatView();

						// 模拟 AI 回复（实际场景可调用后端 API）
						const assistantMessage: ChatMessage = {
						role: 'assistant',
						content: `已收到你的消息："${data.content}"。这是自动回复~`,
						timestamp: Date.now()
						};
						chatHistory.push(assistantMessage);
						context.globalState.update('chatHistory', chatHistory);
						this._updateChatView();
						break;
					}
					case 'clearHistory': {
						chatHistory = [];
						context.globalState.update('chatHistory', chatHistory);
						this._updateChatView();
						break;
					}
				}
			});
		}

		// 生成 Webview HTML
		private _getHtmlForWebview(webview: vscode.Webview) {
		return `
			<!DOCTYPE html>
			<html lang="zh-CN">
			<head>
			<meta charset="UTF-8">
			<style>
				/* 基础样式 */
				.chat-container { height: 100%; display: flex; flex-direction: column; }
				.messages { flex: 1; overflow-y: auto; padding: 10px; }
				.message { margin: 5px 0; padding: 8px; border-radius: 4px; }
				.user { background: #e3f2fd; text-align: right; }
				.assistant { background: #f5f5f5; }
				.input-area { display: flex; padding: 10px; border-top: 1px solid #eee; }
				input { flex: 1; padding: 8px; border: 1px solid #ddd; border-radius: 4px; }
				button { margin-left: 5px; padding: 8px 15px; background: #0078d7; color: white; border: none; border-radius: 4px; cursor: pointer; }
				.clear-btn { background: #f44336; }
			</style>
			</head>
			<body>
			<div class="chat-container">
				<div class="messages" id="messages">${this._renderMessages()}</div>
				<div class="input-area">
				<input type="text" id="input" placeholder="输入消息...">
				<button onclick="sendMessage()">发送</button>
				<button class="clear-btn" onclick="clearHistory()">清空</button>
				</div>
			</div>

			<script>
				// 与扩展后端通信
				const vscode = acquireVsCodeApi();

				// 发送消息
				function sendMessage() {
				const input = document.getElementById('input');
				const content = input.value.trim();
				if (content) {
					vscode.postMessage({ type: 'sendMessage', content });
					input.value = '';
				}
				}

				// 清空历史
				function clearHistory() {
				vscode.postMessage({ type: 'clearHistory' });
				}

				// 监听输入框回车
				document.getElementById('input').addEventListener('keydown', (e) => {
				if (e.key === 'Enter') sendMessage();
				});
			</script>
			</body>
			</html>
		`;
		}

		// 渲染消息列表
		private _renderMessages() {
			return chatHistory.map(msg => `
				<div class="message ${msg.role}">
				<div>${msg.content}</div>
				<div style="font-size: 10px; opacity: 0.5;">${new Date(msg.timestamp).toLocaleTimeString()}</div>
				</div>
			`).join('');
		}

		// 更新聊天视图（重新渲染 HTML）
		private _updateChatView() {
			if (this._view) {
				this._view.webview.html = this._getHtmlForWebview(this._view.webview);
				// 滚动到底部
				this._view.webview.postMessage({ type: 'scrollToBottom' });
			}
		}
	}(context.extensionUri);

	// 注册侧边栏视图
	context.subscriptions.push(
		vscode.window.registerWebviewViewProvider('chatView', chatViewProvider)
	);

	// 注册命令：打开聊天窗口（也可单独创建一个浮动窗口）
	context.subscriptions.push(
		vscode.commands.registerCommand('chat.start', () => {
		// 显示提示，引导用户在侧边栏使用
		vscode.window.showInformationMessage('请在侧边栏的 "Chat 助手" 中开始聊天');
		})
	);
}

		

// This method is called when your extension is deactivated
export function deactivate() {}
