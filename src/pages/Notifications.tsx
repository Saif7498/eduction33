import React, { useState, useEffect } from 'react';
import { Bell, Trash2, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { db, auth } from '../lib/firebase';
import { collection, query, where, orderBy, onSnapshot, doc, updateDoc, deleteDoc, Timestamp } from 'firebase/firestore';
import { getSetting } from '../lib/db';

interface Notification {
  id: string;
  title: string;
  message: string;
  timestamp: any;
  read: boolean;
  userId: string;
}

export default function Notifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [themeColor, setThemeColor] = useState('#ef4444');

  useEffect(() => {
    const checkAdmin = () => {
      const adminAuth = localStorage.getItem('admin_authenticated');
      setIsAdmin(adminAuth === 'true');
    };
    checkAdmin();
    window.addEventListener('storage', checkAdmin);

    getSetting('themeColor').then(color => {
      if (color) setThemeColor(color);
    });

    let unsubscribeUserSnapshot: () => void;
    let unsubscribeAllSnapshot: () => void;

    const unsubscribeAuth = auth.onAuthStateChanged((user) => {
      if (user) {
        let userNotifs: Notification[] = [];
        let allNotifs: Notification[] = [];

        const updateNotifs = () => {
          const readGlobalIds = JSON.parse(localStorage.getItem('read_global_notifications') || '[]');
          const combined = [
            ...userNotifs, 
            ...allNotifs.map(n => ({ ...n, read: readGlobalIds.includes(n.id) }))
          ].sort((a, b) => {
            const timeA = a.timestamp?.toMillis ? a.timestamp.toMillis() : new Date(a.timestamp).getTime();
            const timeB = b.timestamp?.toMillis ? b.timestamp.toMillis() : new Date(b.timestamp).getTime();
            return timeB - timeA;
          });
          setNotifications(combined);
          setLoading(false);
        };

        const qUser = query(
          collection(db, 'notifications'),
          where('userId', '==', user.uid)
        );
        unsubscribeUserSnapshot = onSnapshot(qUser, (snapshot) => {
          userNotifs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Notification[];
          updateNotifs();
        }, (error) => {
          console.error("Error fetching user notifications:", error);
          setLoading(false);
        });

        const qAll = query(
          collection(db, 'notifications'),
          where('userId', '==', 'all')
        );
        unsubscribeAllSnapshot = onSnapshot(qAll, (snapshot) => {
          allNotifs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Notification[];
          updateNotifs();
        }, (error) => {
          console.error("Error fetching global notifications:", error);
          setLoading(false);
        });

      } else {
        if (unsubscribeUserSnapshot) unsubscribeUserSnapshot();
        if (unsubscribeAllSnapshot) unsubscribeAllSnapshot();
        setNotifications([]);
        setLoading(false);
      }
    });

    return () => {
      unsubscribeAuth();
      window.removeEventListener('storage', checkAdmin);
      if (unsubscribeUserSnapshot) unsubscribeUserSnapshot();
      if (unsubscribeAllSnapshot) unsubscribeAllSnapshot();
    };
  }, []);

  const markAsRead = async (id: string, isGlobal: boolean) => {
    if (isGlobal) {
      const readNotifs = JSON.parse(localStorage.getItem('read_global_notifications') || '[]');
      if (!readNotifs.includes(id)) {
        readNotifs.push(id);
        localStorage.setItem('read_global_notifications', JSON.stringify(readNotifs));
        // Force re-render
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
        window.dispatchEvent(new Event('notifications_updated'));
      }
      return;
    }
    try {
      await updateDoc(doc(db, 'notifications', id), {
        read: true
      });
      window.dispatchEvent(new Event('notifications_updated'));
    } catch (error) {
      console.error("Error marking notification as read:", error);
    }
  };

  const deleteNotification = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'notifications', id));
    } catch (error) {
      console.error("Error deleting notification:", error);
    }
  };

  const formatTime = (timestamp: any) => {
    if (!timestamp) return '';
    const date = timestamp instanceof Timestamp ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleString();
  };

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 p-6 pb-24">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center border border-zinc-200">
              <Bell className="w-6 h-6" style={{ color: themeColor }} />
            </div>
            <div>
              <h1 className="text-3xl font-bold">Notifications</h1>
              <p className="text-zinc-500">Stay updated with the latest news</p>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-4">
            <div className="w-10 h-10 border-4 border-zinc-200 border-t-red-500 rounded-full animate-spin"></div>
            <p className="text-zinc-500">Loading notifications...</p>
          </div>
        ) : notifications.length === 0 ? (
          <div className="bg-white/50 border border-zinc-200 rounded-3xl p-12 text-center space-y-4">
            <div className="w-20 h-20 bg-zinc-100 rounded-full flex items-center justify-center mx-auto opacity-20">
              <Bell className="w-10 h-10" />
            </div>
            <h2 className="text-xl font-semibold text-zinc-600">No Notifications</h2>
            <p className="text-zinc-500">You're all caught up! Check back later for updates.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {notifications.map((notif) => (
              <div 
                key={notif.id}
                className={`group bg-white/50 border ${notif.read ? 'border-zinc-200' : 'border-zinc-300'} p-6 rounded-3xl transition-all hover:bg-white relative overflow-hidden`}
              >
                {!notif.read && (
                  <div 
                    className="absolute top-0 left-0 w-1 h-full"
                    style={{ backgroundColor: themeColor }}
                  />
                )}
                
                <div className="flex justify-between items-start mb-2">
                  <h3 className={`font-bold text-lg ${notif.read ? 'text-zinc-600' : 'text-zinc-900'}`}>
                    {notif.title}
                  </h3>
                  <div className="flex items-center space-x-2">
                    {!notif.read && (
                      <button 
                        onClick={() => markAsRead(notif.id, notif.userId === 'all')}
                        className="p-2 text-zinc-500 hover:text-green-500 transition-colors"
                        title="Mark as Read"
                      >
                        <CheckCircle className="w-5 h-5" />
                      </button>
                    )}
                    {(notif.userId !== 'all' || isAdmin) && (
                      <button 
                        onClick={() => deleteNotification(notif.id)}
                        className="p-2 text-zinc-500 hover:text-red-500 transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                </div>
                
                <p className="text-zinc-500 text-sm leading-relaxed mb-4">
                  {notif.message}
                </p>
                
                <div className="flex items-center text-[10px] text-zinc-600 uppercase tracking-widest font-bold">
                  <Clock className="w-3 h-3 mr-1" />
                  {formatTime(notif.timestamp)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
