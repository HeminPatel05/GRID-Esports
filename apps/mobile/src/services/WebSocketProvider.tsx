import React, { createContext, useContext, useEffect, useRef, ReactNode, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

export interface WebSocketMessage {
  type: string;
  data: any;
  timestamp: string;
}

export interface WebSocketContextType {
  connect: (room: string) => void;
  disconnect: () => void;
  sendMessage: (message: WebSocketMessage) => void;
  isConnected: boolean;
  currentRoom: string | null;
}

const WebSocketContext = createContext<WebSocketContextType | undefined>(undefined);

interface WebSocketProviderProps {
  children: ReactNode;
}

export const WebSocketProvider: React.FC<WebSocketProviderProps> = ({ children }) => {
  const wsRef = useRef<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [currentRoom, setCurrentRoom] = useState<string | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const maxReconnectAttempts = 5;
  const baseReconnectDelay = 1000; // 1 second
  const queryClient = useQueryClient();

  const connect = (room: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.close();
    }

    const wsUrl = __DEV__ 
      ? `ws://localhost:8080/rt/connect?room=${encodeURIComponent(room)}`
      : `wss://api.gridpulse.pro/rt/connect?room=${encodeURIComponent(room)}`;

    const ws = new WebSocket(wsUrl);
    
    ws.onopen = () => {
      setIsConnected(true);
      setCurrentRoom(room);
      reconnectAttemptsRef.current = 0;
      console.log(`WebSocket connected to room: ${room}`);
    };

    ws.onmessage = (event) => {
      try {
        const message: WebSocketMessage = JSON.parse(event.data);
        handleIncomingMessage(message);
      } catch (error) {
        console.error('Failed to parse WebSocket message:', error);
      }
    };

    ws.onclose = (event) => {
      setIsConnected(false);
      setCurrentRoom(null);
      console.log('WebSocket disconnected:', event.code, event.reason);
      
      // Attempt to reconnect if not manually closed
      if (event.code !== 1000 && reconnectAttemptsRef.current < maxReconnectAttempts) {
        scheduleReconnect(room);
      }
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    wsRef.current = ws;
  };

  const disconnect = () => {
    if (wsRef.current) {
      wsRef.current.close(1000, 'User disconnected');
      wsRef.current = null;
    }
    setIsConnected(false);
    setCurrentRoom(null);
    
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
  };

  const sendMessage = (message: WebSocketMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
    } else {
      console.warn('WebSocket is not connected');
    }
  };

  const scheduleReconnect = (room: string) => {
    const delay = baseReconnectDelay * Math.pow(2, reconnectAttemptsRef.current);
    reconnectAttemptsRef.current++;
    
    reconnectTimeoutRef.current = setTimeout(() => {
      console.log(`Attempting to reconnect to room: ${room} (attempt ${reconnectAttemptsRef.current})`);
      connect(room);
    }, delay);
  };

  const handleIncomingMessage = (message: WebSocketMessage) => {
    switch (message.type) {
      case 'series_update':
        // Invalidate series queries to trigger refetch
        queryClient.invalidateQueries({ queryKey: ['series', message.data.seriesId] });
        break;
      
      case 'tournament_update':
        // Invalidate tournament queries
        queryClient.invalidateQueries({ queryKey: ['tournament', message.data.tournamentId] });
        break;
      
      case 'player_update':
        // Invalidate player queries
        queryClient.invalidateQueries({ queryKey: ['player', message.data.playerId] });
        break;
      
      case 'live_score_update':
        // Handle live score updates
        queryClient.setQueryData(
          ['series', message.data.seriesId, 'live'],
          (oldData: any) => ({
            ...oldData,
            ...message.data
          })
        );
        break;
      
      default:
        console.log('Received WebSocket message:', message);
    }
  };

  useEffect(() => {
    return () => {
      disconnect();
    };
  }, []);

  const value: WebSocketContextType = {
    connect,
    disconnect,
    sendMessage,
    isConnected,
    currentRoom,
  };

  return (
    <WebSocketContext.Provider value={value}>
      {children}
    </WebSocketContext.Provider>
  );
};

export const useWebSocket = (): WebSocketContextType => {
  const context = useContext(WebSocketContext);
  if (context === undefined) {
    throw new Error('useWebSocket must be used within a WebSocketProvider');
  }
  return context;
};
