import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { KnowledgeBaseUpload } from '@/components/KnowledgeBaseUpload'
import { callAIAgent } from '@/utils/aiAgent'
import type { NormalizedAgentResponse } from '@/utils/aiAgent'
import {
  Search,
  Send,
  Copy,
  ChevronDown,
  ChevronUp,
  Moon,
  Sun,
  Plus,
  Loader2,
  FileText,
  Clock,
  User,
  Upload,
  MessageSquare,
  Database
} from 'lucide-react'
import { cn } from '@/lib/utils'

// Agent Configuration
const AGENT_ID = "69720c56d6d0dcaec111b0a6"
const RAG_ID = "69720c42115a3970d1740948"

// TypeScript Interfaces from actual test response
interface Source {
  document: string
  page: number
  excerpt: string
  relevance_score: number
}

interface AgentResult {
  answer: string
  sources: Source[]
  confidence: string
  follow_up_suggestions: string[]
  context_maintained: boolean
}

interface AgentResponse extends NormalizedAgentResponse {
  result: AgentResult
  metadata?: {
    agent_name?: string
    timestamp?: string
    query_type?: string
  }
}

interface Message {
  id: string
  role: 'user' | 'agent'
  content: string
  response?: AgentResponse
  timestamp: Date
}

interface Conversation {
  id: string
  title: string
  messages: Message[]
  timestamp: Date
}

// Theme context
type Theme = 'light' | 'dark'

// Utility: Generate unique ID
function generateId() {
  return Math.random().toString(36).substring(2) + Date.now().toString(36)
}

// Utility: Format timestamp
function formatTime(date: Date) {
  return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
}

function formatDate(date: Date) {
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)

  if (date.toDateString() === today.toDateString()) {
    return 'Today'
  } else if (date.toDateString() === yesterday.toDateString()) {
    return 'Yesterday'
  } else {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }
}

// Copy to clipboard utility
function copyToClipboard(text: string) {
  navigator.clipboard.writeText(text)
}

// Header Component
function Header({ theme, toggleTheme }: { theme: Theme; toggleTheme: () => void }) {
  return (
    <header className="h-16 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 flex items-center justify-between px-6">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-blue-400 rounded-lg flex items-center justify-center">
          <Search className="w-5 h-5 text-white" />
        </div>
        <h1 className="text-xl font-bold text-gray-900 dark:text-white">Knowledge Search</h1>
      </div>

      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          className="text-gray-600 dark:text-gray-400"
        >
          {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
        </Button>
        <Avatar>
          <AvatarFallback className="bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300">
            <User className="w-5 h-5" />
          </AvatarFallback>
        </Avatar>
      </div>
    </header>
  )
}

// Sidebar Component
function Sidebar({
  conversations,
  activeConversationId,
  onNewChat,
  onSelectConversation,
  showUpload,
  setShowUpload
}: {
  conversations: Conversation[]
  activeConversationId: string | null
  onNewChat: () => void
  onSelectConversation: (id: string) => void
  showUpload: boolean
  setShowUpload: (show: boolean) => void
}) {
  return (
    <aside className="w-64 border-r border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 flex flex-col">
      <div className="p-4 space-y-2">
        <Button
          onClick={onNewChat}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white"
        >
          <Plus className="w-4 h-4 mr-2" />
          New Chat
        </Button>
        <Button
          onClick={() => setShowUpload(!showUpload)}
          variant="outline"
          className="w-full"
        >
          <Upload className="w-4 h-4 mr-2" />
          Manage Docs
        </Button>
      </div>

      <Separator />

      <ScrollArea className="flex-1 px-2">
        <div className="space-y-1 py-2">
          {conversations.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <MessageSquare className="w-8 h-8 mx-auto mb-2 text-gray-400 dark:text-gray-600" />
              <p className="text-sm text-gray-500 dark:text-gray-400">No conversations yet</p>
            </div>
          ) : (
            conversations.map((conv) => (
              <button
                key={conv.id}
                onClick={() => onSelectConversation(conv.id)}
                className={cn(
                  "w-full text-left px-3 py-2 rounded-lg transition-colors",
                  activeConversationId === conv.id
                    ? "bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300"
                    : "hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300"
                )}
              >
                <div className="flex items-start gap-2">
                  <MessageSquare className="w-4 h-4 mt-1 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{conv.title}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1 mt-1">
                      <Clock className="w-3 h-3" />
                      {formatDate(conv.timestamp)} • {formatTime(conv.timestamp)}
                    </p>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </ScrollArea>
    </aside>
  )
}

// Welcome Screen Component
function WelcomeScreen() {
  return (
    <div className="flex-1 flex items-center justify-center p-8">
      <div className="text-center max-w-2xl">
        <div className="w-20 h-20 bg-gradient-to-br from-blue-600 to-blue-400 rounded-2xl flex items-center justify-center mx-auto mb-6">
          <Search className="w-10 h-10 text-white" />
        </div>
        <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
          Welcome to Knowledge Search
        </h2>
        <p className="text-lg text-gray-600 dark:text-gray-400 mb-8">
          Upload PDF documents and ask questions to get instant answers with source citations.
          Powered by semantic search and AI.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
          <Card className="border-gray-200 dark:border-gray-800">
            <CardContent className="pt-6">
              <Search className="w-8 h-8 text-blue-600 mb-3" />
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Semantic Search</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Ask questions in natural language and get relevant answers from your documents.
              </p>
            </CardContent>
          </Card>
          <Card className="border-gray-200 dark:border-gray-800">
            <CardContent className="pt-6">
              <FileText className="w-8 h-8 text-blue-600 mb-3" />
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Source Citations</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Every answer includes references to source documents with page numbers.
              </p>
            </CardContent>
          </Card>
          <Card className="border-gray-200 dark:border-gray-800">
            <CardContent className="pt-6">
              <MessageSquare className="w-8 h-8 text-blue-600 mb-3" />
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Conversation Memory</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Follow-up questions understand context from previous messages.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

// Typing Indicator Component
function TypingIndicator() {
  return (
    <div className="flex items-center gap-1 px-4 py-2">
      <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
      <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
      <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
    </div>
  )
}

// Source Card Component
function SourceCard({ source, index }: { source: Source; index: number }) {
  return (
    <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-blue-600" />
          <span className="text-sm font-medium text-gray-900 dark:text-white">
            {source.document}
          </span>
        </div>
        <Badge variant="outline" className="text-xs">
          Page {source.page}
        </Badge>
      </div>
      {source.excerpt && (
        <p className="text-sm text-gray-600 dark:text-gray-400 italic">
          "{source.excerpt.substring(0, 150)}{source.excerpt.length > 150 ? '...' : ''}"
        </p>
      )}
      {source.relevance_score !== undefined && (
        <div className="mt-2">
          <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
            <span>Relevance</span>
            <span>{(source.relevance_score * 100).toFixed(0)}%</span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5 mt-1">
            <div
              className="bg-blue-600 h-1.5 rounded-full"
              style={{ width: `${source.relevance_score * 100}%` }}
            />
          </div>
        </div>
      )}
    </div>
  )
}

// Message Component
function MessageBubble({ message }: { message: Message }) {
  const [sourcesExpanded, setSourcesExpanded] = useState(false)
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    if (message.response?.result?.answer) {
      copyToClipboard(message.response.result.answer)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  if (message.role === 'user') {
    return (
      <div className="flex justify-end mb-4">
        <div className="max-w-[70%]">
          <div className="bg-blue-600 text-white rounded-2xl rounded-tr-sm px-4 py-3">
            <p className="text-sm whitespace-pre-wrap">{message.content}</p>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 text-right">
            {formatTime(message.timestamp)}
          </p>
        </div>
      </div>
    )
  }

  // Agent message
  const response = message.response
  if (!response) return null

  const hasError = response.status === 'error'
  const result = response.result

  return (
    <div className="flex justify-start mb-4">
      <div className="max-w-[85%]">
        <Card className={cn(
          "border",
          hasError
            ? "border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950"
            : "border-gray-200 dark:border-gray-800"
        )}>
          <CardContent className="pt-4">
            {/* Answer */}
            <div className="mb-4">
              <div className="flex items-start justify-between mb-2">
                <Badge variant={hasError ? "destructive" : "default"} className="mb-2">
                  {hasError ? 'Error' : 'Answer'}
                </Badge>
                {!hasError && result.answer && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleCopy}
                    className="h-7 text-xs"
                  >
                    <Copy className="w-3 h-3 mr-1" />
                    {copied ? 'Copied!' : 'Copy'}
                  </Button>
                )}
              </div>
              <p className="text-sm text-gray-900 dark:text-white whitespace-pre-wrap leading-relaxed">
                {result.answer}
              </p>
            </div>

            {/* Confidence Score */}
            {!hasError && result.confidence && parseFloat(result.confidence) > 0 && (
              <div className="mb-4">
                <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400 mb-1">
                  <span>Confidence</span>
                  <span>{(parseFloat(result.confidence) * 100).toFixed(0)}%</span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className={cn(
                      "h-2 rounded-full",
                      parseFloat(result.confidence) >= 0.7 ? "bg-green-600" :
                      parseFloat(result.confidence) >= 0.4 ? "bg-yellow-600" :
                      "bg-orange-600"
                    )}
                    style={{ width: `${parseFloat(result.confidence) * 100}%` }}
                  />
                </div>
              </div>
            )}

            {/* Sources */}
            {!hasError && result.sources && result.sources.length > 0 && (
              <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                <button
                  onClick={() => setSourcesExpanded(!sourcesExpanded)}
                  className="flex items-center justify-between w-full text-left mb-3"
                >
                  <span className="text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    Sources ({result.sources.length})
                  </span>
                  {sourcesExpanded ? (
                    <ChevronUp className="w-4 h-4 text-gray-500" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-gray-500" />
                  )}
                </button>

                {sourcesExpanded && (
                  <div className="space-y-2">
                    {result.sources.map((source, idx) => (
                      <SourceCard key={idx} source={source} index={idx} />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Follow-up Suggestions */}
            {!hasError && result.follow_up_suggestions && result.follow_up_suggestions.length > 0 && (
              <div className="border-t border-gray-200 dark:border-gray-700 pt-4 mt-4">
                <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2">
                  Suggested follow-ups:
                </p>
                <div className="flex flex-wrap gap-2">
                  {result.follow_up_suggestions.map((suggestion, idx) => (
                    <button
                      key={idx}
                      className="text-xs px-3 py-1.5 bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 rounded-full hover:bg-blue-100 dark:hover:bg-blue-900 transition-colors"
                      onClick={() => {
                        const event = new CustomEvent('select-suggestion', { detail: suggestion })
                        window.dispatchEvent(event)
                      }}
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Metadata */}
            {response.metadata && (
              <div className="mt-4 pt-3 border-t border-gray-200 dark:border-gray-700">
                <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                  {response.metadata.query_type && (
                    <span className="flex items-center gap-1">
                      <Database className="w-3 h-3" />
                      {response.metadata.query_type}
                    </span>
                  )}
                  {response.metadata.timestamp && (
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatTime(new Date(response.metadata.timestamp))}
                    </span>
                  )}
                  {result.context_maintained && (
                    <Badge variant="outline" className="text-xs h-5">
                      Context maintained
                    </Badge>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

// Chat Area Component
function ChatArea({
  messages,
  loading,
  onSendMessage
}: {
  messages: Message[]
  loading: boolean
  onSendMessage: (content: string) => void
}) {
  const [input, setInput] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, loading])

  // Listen for suggestion clicks
  useEffect(() => {
    const handleSuggestion = (e: Event) => {
      const customEvent = e as CustomEvent
      setInput(customEvent.detail)
      textareaRef.current?.focus()
    }
    window.addEventListener('select-suggestion', handleSuggestion)
    return () => window.removeEventListener('select-suggestion', handleSuggestion)
  }, [])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (input.trim() && !loading) {
      onSendMessage(input.trim())
      setInput('')
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e)
    }
  }

  return (
    <div className="flex-1 flex flex-col">
      {/* Messages Area */}
      <ScrollArea className="flex-1 p-6" ref={scrollRef}>
        {messages.map((message) => (
          <MessageBubble key={message.id} message={message} />
        ))}
        {loading && (
          <div className="flex justify-start mb-4">
            <Card className="border-gray-200 dark:border-gray-800">
              <CardContent className="p-4">
                <TypingIndicator />
              </CardContent>
            </Card>
          </div>
        )}
      </ScrollArea>

      {/* Input Area */}
      <div className="border-t border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
        <form onSubmit={handleSubmit} className="max-w-4xl mx-auto">
          <div className="flex items-end gap-2">
            <div className="flex-1 relative">
              <Textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask a question..."
                className="resize-none pr-24 min-h-[52px] max-h-32"
                rows={1}
              />
              <div className="absolute right-3 bottom-3 text-xs text-gray-400 dark:text-gray-500 flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-800 rounded border border-gray-300 dark:border-gray-700">
                  ⌘
                </kbd>
                <kbd className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-800 rounded border border-gray-300 dark:border-gray-700">
                  Enter
                </kbd>
              </div>
            </div>
            <Button
              type="submit"
              disabled={!input.trim() || loading}
              className="h-[52px] bg-blue-600 hover:bg-blue-700 text-white"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

// Main Home Component
export default function Home() {
  const [theme, setTheme] = useState<Theme>('dark')
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [showUpload, setShowUpload] = useState(false)

  // Apply theme to document
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [theme])

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light')
  }

  const activeConversation = conversations.find(c => c.id === activeConversationId)

  const handleNewChat = () => {
    const newConv: Conversation = {
      id: generateId(),
      title: 'New Conversation',
      messages: [],
      timestamp: new Date()
    }
    setConversations(prev => [newConv, ...prev])
    setActiveConversationId(newConv.id)
    setShowUpload(false)
  }

  const handleSelectConversation = (id: string) => {
    setActiveConversationId(id)
    setShowUpload(false)
  }

  const handleSendMessage = async (content: string) => {
    if (!activeConversationId) {
      handleNewChat()
      // Wait for state update
      setTimeout(() => handleSendMessage(content), 100)
      return
    }

    // Add user message
    const userMessage: Message = {
      id: generateId(),
      role: 'user',
      content,
      timestamp: new Date()
    }

    setConversations(prev => prev.map(conv => {
      if (conv.id === activeConversationId) {
        return {
          ...conv,
          messages: [...conv.messages, userMessage],
          title: conv.messages.length === 0 ? content.substring(0, 50) : conv.title
        }
      }
      return conv
    }))

    // Call agent
    setLoading(true)
    try {
      const result = await callAIAgent(content, AGENT_ID)

      const agentMessage: Message = {
        id: generateId(),
        role: 'agent',
        content: '',
        response: result.response as AgentResponse,
        timestamp: new Date()
      }

      setConversations(prev => prev.map(conv => {
        if (conv.id === activeConversationId) {
          return {
            ...conv,
            messages: [...conv.messages, agentMessage]
          }
        }
        return conv
      }))
    } catch (error) {
      console.error('Agent call failed:', error)

      // Add error message
      const errorMessage: Message = {
        id: generateId(),
        role: 'agent',
        content: '',
        response: {
          status: 'error',
          result: {
            answer: 'Failed to get response from the agent. Please try again.',
            sources: [],
            confidence: '0.0',
            follow_up_suggestions: [],
            context_maintained: false
          }
        } as AgentResponse,
        timestamp: new Date()
      }

      setConversations(prev => prev.map(conv => {
        if (conv.id === activeConversationId) {
          return {
            ...conv,
            messages: [...conv.messages, errorMessage]
          }
        }
        return conv
      }))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="h-screen flex flex-col bg-gray-50 dark:bg-[#1a1a2e]">
      <Header theme={theme} toggleTheme={toggleTheme} />

      <div className="flex-1 flex overflow-hidden">
        <Sidebar
          conversations={conversations}
          activeConversationId={activeConversationId}
          onNewChat={handleNewChat}
          onSelectConversation={handleSelectConversation}
          showUpload={showUpload}
          setShowUpload={setShowUpload}
        />

        <main className="flex-1 flex flex-col">
          {showUpload ? (
            <div className="flex-1 overflow-auto p-6">
              <div className="max-w-4xl mx-auto">
                <div className="mb-6">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                    Manage Documents
                  </h2>
                  <p className="text-gray-600 dark:text-gray-400">
                    Upload PDF documents to your knowledge base to enable searching and question answering.
                  </p>
                </div>
                <KnowledgeBaseUpload
                  ragId={RAG_ID}
                  onUploadSuccess={(doc) => console.log('Uploaded:', doc)}
                  onDeleteSuccess={(fileName) => console.log('Deleted:', fileName)}
                />
              </div>
            </div>
          ) : activeConversation ? (
            <ChatArea
              messages={activeConversation.messages}
              loading={loading}
              onSendMessage={handleSendMessage}
            />
          ) : (
            <WelcomeScreen />
          )}
        </main>
      </div>
    </div>
  )
}
