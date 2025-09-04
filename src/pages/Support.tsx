import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Send, Bot, User, Users, Circle } from "lucide-react";
import { toast } from "sonner";

interface Message {
  id: string;
  content: string;
  sender: 'user' | 'support';
  timestamp: Date;
}

interface ActiveUser {
  id: string;
  name: string;
  email: string;
  isTyping: boolean;
  lastSeen: Date;
  status: 'online' | 'away' | 'offline';
}

export default function Support() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      content: '¡Hola! Bienvenido al Canal de Soporte. ¿En qué puedo ayudarte hoy?',
      sender: 'support',
      timestamp: new Date()
    }
  ]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeUsers] = useState<ActiveUser[]>([
    {
      id: '1',
      name: 'Ronald Meza',
      email: 'supervisorti@livigui.com',
      isTyping: false,
      lastSeen: new Date(),
      status: 'online'
    },
    {
      id: '2',
      name: 'Marco Reyes',
      email: 'mreyes@livigui.com',
      isTyping: true,
      lastSeen: new Date(Date.now() - 30000),
      status: 'online'
    },
    {
      id: '3',
      name: 'Francisco Cerezo',
      email: 'gerentetecnicocomercial@livigui.com',
      isTyping: false,
      lastSeen: new Date(Date.now() - 120000),
      status: 'away'
    }
  ]);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  const getStatusColor = (status: ActiveUser['status']) => {
    switch (status) {
      case 'online': return 'text-green-500';
      case 'away': return 'text-yellow-500';
      case 'offline': return 'text-gray-500';
    }
  };

  const getStatusText = (user: ActiveUser) => {
    if (user.isTyping) return 'Escribiendo...';
    if (user.status === 'online') return 'En línea';
    if (user.status === 'away') return 'Ausente';
    return 'Desconectado';
  };

  const scrollToBottom = () => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Request notification permission on component mount
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  const showNotification = (message: string, type: 'sent' | 'received') => {
    // Sonner toast notification (always show)
    toast(message, {
      description: type === 'sent' ? 'Tu mensaje ha sido enviado' : 'Nuevo mensaje de soporte',
      duration: 3000,
    });

    // Browser notification (MS Teams style)
    if ('Notification' in window && Notification.permission === 'granted') {
      const notification = new Notification('Canal de Soporte', {
        body: message,
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        tag: 'support-chat',
        requireInteraction: false,
      });

      // Auto close after 4 seconds
      setTimeout(() => notification.close(), 4000);
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      content: newMessage.trim(),
      sender: 'user',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setNewMessage('');
    setIsLoading(true);

    // Show notification for sent message
    showNotification(userMessage.content, 'sent');

    // Simulate support response
    setTimeout(() => {
      const supportResponse: Message = {
        id: (Date.now() + 1).toString(),
        content: 'Gracias por tu mensaje. Un agente de soporte se pondrá en contacto contigo pronto para ayudarte con tu consulta.',
        sender: 'support',
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, supportResponse]);
      setIsLoading(false);
      
      // Show notification for received message
      showNotification(supportResponse.content, 'received');
    }, 1500);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="flex-1 p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-foreground mb-2">Canal de Soporte</h1>
        <p className="text-muted-foreground">
          Chatea con nuestro equipo de soporte para resolver tus dudas y problemas
        </p>
      </div>

      <div className="flex gap-6 h-[calc(100vh-12rem)]">
        {/* Main chat area */}
        <Card className="flex-1 flex flex-col">
          <CardHeader className="flex-shrink-0 border-b">
            <CardTitle className="flex items-center gap-2">
              <Bot className="h-5 w-5" />
              Chat de Soporte
            </CardTitle>
          </CardHeader>
          
          <CardContent className="flex-1 flex flex-col p-0">
            <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
              <div className="space-y-4">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex gap-3 ${
                      message.sender === 'user' ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    {message.sender === 'support' && (
                      <Avatar className="h-8 w-8 bg-primary">
                        <AvatarFallback>
                          <Bot className="h-4 w-4 text-primary-foreground" />
                        </AvatarFallback>
                      </Avatar>
                    )}
                    
                    <div
                      className={`max-w-[80%] rounded-lg px-4 py-2 ${
                        message.sender === 'user'
                          ? 'bg-primary text-primary-foreground ml-auto'
                          : 'bg-muted text-foreground'
                      }`}
                    >
                      <p className="text-sm">{message.content}</p>
                      <p className="text-xs mt-1 opacity-70">
                        {message.timestamp.toLocaleTimeString('es-ES', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                    
                    {message.sender === 'user' && (
                      <Avatar className="h-8 w-8 bg-secondary">
                        <AvatarFallback>
                          <User className="h-4 w-4 text-secondary-foreground" />
                        </AvatarFallback>
                      </Avatar>
                    )}
                  </div>
                ))}
                
                {isLoading && (
                  <div className="flex gap-3 justify-start">
                    <Avatar className="h-8 w-8 bg-primary">
                      <AvatarFallback>
                        <Bot className="h-4 w-4 text-primary-foreground" />
                      </AvatarFallback>
                    </Avatar>
                    <div className="bg-muted text-foreground rounded-lg px-4 py-2">
                      <div className="flex gap-1">
                        <div className="w-2 h-2 bg-current rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                        <div className="w-2 h-2 bg-current rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                        <div className="w-2 h-2 bg-current rounded-full animate-bounce"></div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>
            
            <div className="border-t p-4">
              <div className="flex gap-2">
                <Input
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Escribe tu mensaje..."
                  disabled={isLoading}
                  className="flex-1"
                />
                <Button 
                  onClick={handleSendMessage} 
                  disabled={!newMessage.trim() || isLoading}
                  size="icon"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Users sidebar */}
        <Card className="w-80 flex flex-col">
          <CardHeader className="flex-shrink-0 border-b">
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Usuarios Activos ({activeUsers.filter(u => u.status !== 'offline').length})
            </CardTitle>
          </CardHeader>
          
          <CardContent className="flex-1 p-0">
            <ScrollArea className="h-full">
              <div className="p-4 space-y-3">
                {activeUsers.map((user) => (
                  <div key={user.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="relative">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className="text-sm">
                          {user.name.split(' ').map(n => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      <Circle 
                        className={`absolute -bottom-1 -right-1 h-4 w-4 fill-current ${getStatusColor(user.status)}`}
                      />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium truncate">{user.name}</p>
                        {user.email === 'supervisorti@livigui.com' && (
                          <Badge variant="secondary" className="text-xs">Supervisor</Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`text-xs ${getStatusColor(user.status)}`}>
                          {getStatusText(user)}
                        </span>
                        {user.isTyping && (
                          <div className="flex gap-1">
                            <div className="w-1 h-1 bg-primary rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                            <div className="w-1 h-1 bg-primary rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                            <div className="w-1 h-1 bg-primary rounded-full animate-bounce"></div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              
              <Separator className="mx-4" />
              
              <div className="p-4">
                <p className="text-xs text-muted-foreground mb-3">Información del Canal</p>
                <div className="space-y-2 text-xs text-muted-foreground">
                  <div className="flex justify-between">
                    <span>Supervisor:</span>
                    <span>supervisorti@livigui.com</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Mensajes de hoy:</span>
                    <span>{messages.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Usuarios en línea:</span>
                    <span>{activeUsers.filter(u => u.status === 'online').length}</span>
                  </div>
                </div>
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}