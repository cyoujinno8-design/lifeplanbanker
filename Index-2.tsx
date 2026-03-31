import { useState, useRef, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Send, Upload, TrendingUp, MessageCircle, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import FileUpload from '@/components/FileUpload';
import ChatMessage from '@/components/ChatMessage';
import ProfileSummary from '@/components/ProfileSummary';
import FinancialChart from '@/components/FinancialChart';
import ApiSettings from '@/components/ApiSettings';
import { parseAccountMeisai, parseLoanReview, generateProfileText, AccountData, LoanReviewData } from '@/lib/xlsx-parser';
import { useChat } from '@/hooks/useChat';

const Index = () => {
  const [accountData, setAccountData] = useState<AccountData | null>(null);
  const [loanData, setLoanData] = useState<LoanReviewData | null>(null);
  const [analysisStarted, setAnalysisStarted] = useState(false);
  const [accountLoading, setAccountLoading] = useState(false);
  const [loanLoading, setLoanLoading] = useState(false);
  const [accountError, setAccountError] = useState('');
  const [loanError, setLoanError] = useState('');
  const [input, setInput] = useState('');
  const [activeTab, setActiveTab] = useState('chat');
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('gemini-2.5-flash');

  const profileText = accountData ? generateProfileText(accountData, loanData) : null;
  const { messages, isLoading, sendMessage, startAnalysis, projectionData } = useChat(profileText, apiKey, model);
  
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const canStart = !!accountData && !!apiKey;
  const showMainScreen = analysisStarted && canStart;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleAccountFile = useCallback(async (file: File) => {
    setAccountLoading(true);
    setAccountError('');
    try {
      const data = await parseAccountMeisai(file);
      setAccountData(data);
    } catch {
      setAccountError('ファイルの読み込みに失敗しました');
    } finally {
      setAccountLoading(false);
    }
  }, []);

  const handleLoanFile = useCallback(async (file: File) => {
    setLoanLoading(true);
    setLoanError('');
    try {
      const data = await parseLoanReview(file);
      setLoanData(data);
    } catch {
      setLoanError('ファイルの読み込みに失敗しました');
    } finally {
      setLoanLoading(false);
    }
  }, []);

  const handleSend = useCallback(() => {
    if (!input.trim() || isLoading) return;
    sendMessage(input.trim());
    setInput('');
  }, [input, isLoading, sendMessage]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }, [handleSend]);

  // Upload screen
  if (!showMainScreen) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-lg space-y-6"
        >
          <div className="text-center space-y-2">
            <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <TrendingUp className="w-7 h-7 text-primary" />
            </div>
            <h1 className="text-2xl font-bold">ライフプラン AI</h1>
            <p className="text-muted-foreground text-sm">
              あなたの金融データからAIが最適なライフプランを提案します
            </p>
          </div>

          <ApiSettings
            apiKey={apiKey}
            model={model}
            onApiKeyChange={setApiKey}
            onModelChange={setModel}
          />

          <div className="space-y-3">
            <FileUpload
              label="口座情報・入出金明細"
              description="口座情報と入出金履歴のExcelファイル（必須）"
              onFileSelect={handleAccountFile}
              isLoaded={!!accountData}
              isLoading={accountLoading}
              error={accountError}
            />
            <FileUpload
              label="住宅ローン審査情報"
              description="住宅ローン審査時の顧客情報シート（任意）"
              onFileSelect={handleLoanFile}
              isLoaded={!!loanData}
              isLoading={loanLoading}
              error={loanError}
            />
          </div>

          {accountData && apiKey && (
            <Button onClick={() => setAnalysisStarted(true)} className="w-full rounded-xl" size="lg">
              <TrendingUp className="w-4 h-4 mr-2" />
              {loanData ? '分析を開始する' : '口座情報のみで分析を開始'}
            </Button>
          )}
          {accountData && !apiKey && (
            <p className="text-xs text-center text-destructive">APIキーを入力すると分析を開始できます</p>
          )}

          <p className="text-xs text-center text-muted-foreground">
            アップロードされたデータはAI分析にのみ使用され、安全に処理されます
          </p>
        </motion.div>
      </div>
    );
  }

  // Main app screen
  return (
    <div className="h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b border-border bg-card px-4 py-3 flex items-center gap-3 flex-shrink-0">
        <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
          <TrendingUp className="w-4 h-4 text-primary" />
        </div>
        <div>
          <h1 className="text-sm font-semibold">ライフプラン AI</h1>
          <p className="text-xs text-muted-foreground">{loanData?.raw['氏名（漢字）'] || accountData?.accountHolder || 'お客様'}のライフプラン</p>
        </div>
      </header>
      <ApiSettings
        apiKey={apiKey}
        model={model}
        onApiKeyChange={setApiKey}
        onModelChange={setModel}
        compact
      />

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0">
        <TabsList className="mx-4 mt-2 self-start bg-muted">
          <TabsTrigger value="chat" className="gap-1.5 text-xs">
            <MessageCircle className="w-3.5 h-3.5" />
            チャット
          </TabsTrigger>
          <TabsTrigger value="profile" className="gap-1.5 text-xs">
            <Upload className="w-3.5 h-3.5" />
            プロファイル
          </TabsTrigger>
          <TabsTrigger value="chart" className="gap-1.5 text-xs">
            <TrendingUp className="w-3.5 h-3.5" />
            グラフ
          </TabsTrigger>
        </TabsList>

        {/* Chat Tab */}
        <TabsContent value="chat" className="flex-1 flex flex-col min-h-0 mt-0 px-0">
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
            {messages.length === 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center justify-center h-full gap-4 text-center"
              >
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
                  <MessageCircle className="w-8 h-8 text-primary" />
                </div>
                <div>
                  <p className="font-medium">データの読み込みが完了しました！</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    AIがあなたのデータを分析して、ライフプランを提案します
                  </p>
                </div>
                <Button onClick={startAnalysis} size="lg" className="rounded-full mt-2">
                  <TrendingUp className="w-4 h-4 mr-2" />
                  分析を開始する
                </Button>
              </motion.div>
            )}
            {messages.map((msg, i) => (
              <ChatMessage key={i} role={msg.role} content={msg.content} />
            ))}
            {isLoading && messages[messages.length - 1]?.role !== 'assistant' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                  <MessageCircle className="w-4 h-4 text-primary-foreground" />
                </div>
                <div className="bg-card border border-border rounded-2xl px-4 py-3 shadow-sm">
                  <div className="flex gap-1">
                    <span className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </motion.div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Input */}
          <div className="border-t border-border bg-card px-4 py-3 flex-shrink-0">
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="メッセージを入力..."
                rows={1}
                className="flex-1 resize-none bg-muted rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring max-h-32"
                style={{ minHeight: '40px' }}
              />
              <Button
                onClick={handleSend}
                disabled={!input.trim() || isLoading}
                size="icon"
                className="rounded-xl h-10 w-10 flex-shrink-0"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </TabsContent>

        {/* Profile Tab */}
        <TabsContent value="profile" className="flex-1 overflow-y-auto px-4 py-4 mt-0">
          <ProfileSummary loanData={loanData} accountData={accountData} />
        </TabsContent>

        {/* Chart Tab */}
        <TabsContent value="chart" className="flex-1 overflow-y-auto px-4 py-4 mt-0">
          <FinancialChart accountData={accountData} projectionData={projectionData} />
          {projectionData.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <TrendingUp className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">チャットで分析を開始すると、資産推移グラフが表示されます</p>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Index;
