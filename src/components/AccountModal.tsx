import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { User, Mail, Shield, Calendar, LogOut, Settings } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AccountModal({ isOpen, onClose }: AccountModalProps) {
  const { user, logout } = useAuth();

  if (!user) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md z-[101] p-4"
          >
            <Card className="border-2 shadow-2xl overflow-hidden">
              <div className="h-32 bg-gradient-to-r from-black to-zinc-800 relative">
                <div className="absolute -bottom-12 left-8">
                  <div className="h-24 w-24 rounded-2xl bg-background border-4 border-background shadow-xl flex items-center justify-center">
                    <User className="h-12 w-12 text-primary" />
                  </div>
                </div>
              </div>
              
              <CardHeader className="pt-16 pb-4">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-2xl font-black uppercase tracking-tight">{user.username}</CardTitle>
                    <p className="text-muted-foreground text-sm">Member since April 2026</p>
                  </div>
                  <div className="bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                    {user.role || 'User'}
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/30">
                    <Mail className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="text-xs font-bold uppercase text-muted-foreground tracking-widest">Email Address</p>
                      <p className="font-medium">{user.email}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/30">
                    <Shield className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="text-xs font-bold uppercase text-muted-foreground tracking-widest">Account Status</p>
                      <p className="font-medium">Verified Account</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Button variant="outline" className="w-full justify-start gap-2" onClick={onClose}>
                    <Settings className="h-4 w-4" /> Settings
                  </Button>
                  <Button 
                    variant="destructive" 
                    className="w-full justify-start gap-2"
                    onClick={() => {
                      logout();
                      onClose();
                    }}
                  >
                    <LogOut className="h-4 w-4" /> Logout
                  </Button>
                </div>

                <Button variant="ghost" className="w-full text-muted-foreground text-xs" onClick={onClose}>
                  Close Profile
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
