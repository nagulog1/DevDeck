import { useEffect, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api, ExploreItem } from '../lib/api';
import { imageUrl } from '../lib/config';
import { useAuth } from '../lib/auth';
import { colors } from '../theme';
import Nav from '../components/Nav';
import { Actions, Avatar, Body, Btn, Display, Field, Label, Mono, Notice } from '../components/ui';

// Searchable directory of public cards (Explore on the web). Same 250 ms debounce and paging.
export default function Explore() {
  const { user } = useAuth();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<ExploreItem[]>([]);
  const [total, setTotal] = useState(0);
  const [pageSize, setPageSize] = useState(12);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      api.explore(q, page).then((r) => { setItems(r.profiles); setTotal(r.total); setPageSize(r.pageSize); setError(''); })
        .catch((e) => setError(e.message)).finally(() => setLoaded(true));
    }, 250);
    return () => clearTimeout(t);
  }, [q, page]);

  const pages = Math.max(1, Math.ceil(total / pageSize));
  const header = (
    <View style={{ gap: 24, marginBottom: 20 }}>
      <Display size={52} accessibilityRole="header">Explore</Display>
      <Field label="Search developers" value={q} placeholder="name, username or headline" onChange={(v) => { setQ(v); setPage(1); }} />
      <Notice>{error}</Notice>
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.paper }} edges={['top', 'left', 'right']}>
      <Nav back right={<Btn small kind="dark" title={user ? 'Dashboard' : 'Make your card'} onPress={() => router.push(user ? '/dashboard' : '/login')} />} />
      <FlatList
        data={items}
        keyExtractor={(p) => p.username}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 28, paddingBottom: 56, gap: 12 }}
        ListHeaderComponent={header}
        ListEmptyComponent={loaded && !error ? <Label>No profiles found</Label> : undefined}
        renderItem={({ item: p }) => (
          <Pressable accessibilityRole="link" onPress={() => router.push(`/u/${p.username}`)}
            style={({ pressed }) => ({ flexDirection: 'row', gap: 16, padding: 20, borderWidth: 1, borderColor: pressed ? colors.ink : colors.line, borderRadius: 16 })}>
            <Avatar name={p.name} uri={p.has_avatar ? imageUrl(p.username, 'avatar', p.avatar_version) : null} size={40} letters={1} />
            <View style={{ flex: 1, gap: 2 }}>
              <Display size={20} style={{ letterSpacing: -0.4 }}>{p.name}</Display>
              <Mono muted>@{p.username}</Mono>
              {p.headline ? <Body muted>{p.headline}</Body> : null}
              {(p.stars != null || p.solved != null) && (
                <Mono muted>{p.stars != null ? `${p.stars} stars ` : ''}{p.solved != null ? `${p.solved} solved` : ''}</Mono>
              )}
            </View>
          </Pressable>
        )}
        ListFooterComponent={pages > 1 ? (
          <Actions style={{ marginTop: 16, alignItems: 'center' }}>
            <Btn small title="Previous" disabled={page <= 1} onPress={() => setPage(page - 1)} />
            <Label>Page {page} of {pages}</Label>
            <Btn small title="Next" disabled={page >= pages} onPress={() => setPage(page + 1)} />
          </Actions>
        ) : undefined}
      />
    </SafeAreaView>
  );
}
