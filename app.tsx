import { useEffect, useRef, useState } from 'react';
import {
  definePluginApp, useSdk, ThreadChat,
  experimental_useAppPanel, experimental_InfoSection as InfoSection,
  experimental_InfoList as InfoList, experimental_InfoListRow as InfoListRow,
  experimental_Icon as Icon, experimental_THREAD_INFO_SECTION_GROUPS as GROUPS,
  type ExperimentalThreadActionTabProps,
} from '@get-bb/plugin-sdk/app';

type Chat = { id: string; title: string | null; titleFallback: string | null; updatedAt: number };

function SideChats({ threadId }: { threadId: string }) {
  const sdk = useSdk();
  const panel = experimental_useAppPanel();
  const [chats, setChats] = useState<Chat[]>([]);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [names, setNames] = useState<Record<string, string>>({});
  useEffect(() => {
    let active = true;
    let refreshing = false;
    const derivedNames = new Map<string, string>();
    async function refresh() {
      if (refreshing) return;
      refreshing = true;
      try {
        const all: Chat[] = [];
        let offset = 0;
        for (const originPluginId of ['side-chat', 'side-chat-list']) {
        offset = 0;
        for (;;) {
          const page = await sdk.threads.list({ sourceThreadId: threadId, originKind: 'fork', originPluginId, includeHidden: true, archived: false, limit: 100, offset });
          all.push(...page);
          if (page.length < 100) break;
          offset += page.length;
        }
        }
        if (active) { setChats(all.sort((a, b) => b.updatedAt - a.updatedAt)); setError(false); setLoading(false); }
        await Promise.all(all.filter(chat => !chat.title && !derivedNames.has(chat.id)).map(async chat => {
          try {
            let afterSeq = 0;
            for (;;) {
              const events = await sdk.threads.events.list({ threadId: chat.id, types: ['client/turn/requested'], afterSeq, limit: 100 });
              for (const event of events) {
                const data = event.data as { initiator?: string; input?: Array<{ type?: string; text?: string }> };
                if (data.initiator !== 'user') continue;
                const text = data.input?.filter(part => part.type === 'text' && typeof part.text === 'string').map(part => part.text).join(' ').replace(/\s+/g, ' ').trim();
                if (text) {
                  const chars = Array.from(text);
                  derivedNames.set(chat.id, chars.length > 48 ? chars.slice(0, 47).join('').trimEnd() + '…' : text);
                  return;
                }
              }
              if (events.length < 100) return;
              afterSeq = events[events.length - 1].seq;
            }
          } catch (error) { console.error('Не удалось получить название бокового чата:', error); }
        }));
        if (active) setNames(Object.fromEntries(derivedNames));
      } catch { if (active) { setError(true); setLoading(false); } }
      finally { refreshing = false; }
    }
    setChats([]); setNames({}); setError(false); setLoading(true); void refresh();
    const timer = window.setInterval(refresh, 15000);
    return () => { active = false; window.clearInterval(timer); };
  }, [sdk, threadId]);
  return <InfoSection label="Боковые чаты" count={chats.length}>
    {error && <p role="status">Не удалось загрузить боковые чаты. Повторяем попытку…</p>}
    {!chats.length && !error && <p className="text-xs">{loading ? 'Загрузка…' : 'Пока нет боковых чатов.'}</p>}
    <InfoList items={chats} getKey={chat => chat.id} renderItem={chat =>
      <InfoListRow leading={<Icon name="SideChat" />} name={chat.title || names[chat.id] || chat.titleFallback || 'Боковой чат'} onSelect={() => panel.openTab({ tab: { id: 'chat', context: { kind: 'thread' }, availability: 'action' }, title: chat.title || names[chat.id] || chat.titleFallback || 'Боковой чат', params: { threadId: chat.id } })} />
    } />
  </InfoSection>;
}
function ChatTab({ params, threadId }: ExperimentalThreadActionTabProps) {
  const sdk = useSdk();
  const panel = experimental_useAppPanel();
  const started = useRef(false);
  const [error, setError] = useState(false);
  const [createdChatId, setCreatedChatId] = useState<string | null>(null);
  const [slow, setSlow] = useState(false);
  const chatId = params && typeof params === 'object' && !Array.isArray(params) && typeof params.threadId === 'string' ? params.threadId : createdChatId;
  useEffect(() => {
    if (chatId || started.current) return;
    started.current = true;
    const timer = window.setTimeout(() => setSlow(true), 30000);
    const emptyTab = panel.getTabs().tabs.find(tab => tab.detail.kind === 'plugin' && tab.detail.pluginId === 'side-chat-list' && tab.detail.tab.id === 'chat' && tab.detail.params === null);
    void sdk.threads.fork({ sourceThreadId: threadId, visibility: 'hidden', lifecycleOwnerThreadId: threadId }).then(chat => {
      window.clearTimeout(timer);
      if (panel.openTab({ tab: { id: 'chat', context: { kind: 'thread' }, availability: 'action' }, title: 'Боковой чат', params: { threadId: chat.id } }) && emptyTab) panel.closeTab(emptyTab.key);
      else setCreatedChatId(chat.id);
    }).catch(error => { window.clearTimeout(timer); console.error('Не удалось создать боковой чат:', error); setError(true); });
    return () => window.clearTimeout(timer);
  }, [chatId, panel, sdk, threadId]);
  if (!chatId) return <p role="status">{error ? 'Не удалось создать боковой чат. Закройте вкладку и попробуйте снова.' : slow ? 'Создание бокового чата занимает больше времени, чем обычно. Запрос ещё выполняется.' : 'Создаём боковой чат…'}</p>;
  return <ThreadChat threadId={chatId} variant="compact" layout="contained" permissionPolicy="editable" className="min-h-0 flex-1" />;
}
export default definePluginApp(app => {
  app.slots.experimental_threadInfoSection({ id: 'side-chats', group: GROUPS.related, component: SideChats });
  app.slots.experimental_tab({ id: 'chat', context: { kind: 'thread' }, availability: 'action', title: 'Боковой чат', icon: 'SideChat', layout: 'flush', component: ChatTab });
});
