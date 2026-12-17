import { useEffect } from 'react';
import { Header } from './components/Header';
import { Toasts } from './components/ui';
import { ArchiveScreen } from './screens/ArchiveScreen';
import { ForumScreen } from './screens/ForumScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { SheetScreen } from './screens/SheetScreen';
import { VttScreen } from './vtt/VttScreen';
import { ensureSeed } from './lib/archive';
import { initCloud } from './lib/cloud';
import { initTab, ui } from './lib/ui';

export default function App() {
  const { tab } = ui.use();
  useEffect(() => { initTab(); void ensureSeed(); void initCloud(); }, []);
  return (
    <>
      <Header />
      {/* стол всегда смонтирован: комната, холст и туман не теряются при смене вкладки */}
      <VttScreen active={tab === 'table'} />
      {tab === 'sheet' && <SheetScreen />}
      {tab === 'archive' && <ArchiveScreen />}
      {tab === 'forum' && <ForumScreen />}
      {tab === 'profile' && <ProfileScreen />}
      <Toasts />
    </>
  );
}
