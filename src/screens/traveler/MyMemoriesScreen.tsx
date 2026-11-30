import React from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { EmptyScrapbook, JournalHeader, LoadingScrapbook, MemoryCard, ScrapbookScreen } from '../../components';
import { useAuth } from '../../contexts/AuthContext';
import { useUserMemories } from '../../hooks/useUserMemories';
import type { TravelerStackParamList } from '../../types';

export function MyMemoriesScreen({ onNew }: { onNew: () => void }) {
  const navigation = useNavigation<NativeStackNavigationProp<TravelerStackParamList>>(); const { account } = useAuth();
  const { memories, loading, error } = useUserMemories(account?.uid);
  return (
    <ScrapbookScreen>
      <JournalHeader eyebrow="Meu álbum" title="Minhas memórias" subtitle="Seu álbum em ordem de viagem, da página mais recente para a mais antiga." />
      {loading ? <LoadingScrapbook /> : error ? <EmptyScrapbook title="O álbum não abriu" message={error} /> : memories.length ? memories.map((memory) => <MemoryCard key={memory.id} memory={memory} onPress={() => navigation.navigate('MemoryDetails', { memoryId: memory.id })} />) : <EmptyScrapbook title="Álbum vazio" message="A primeira memória costuma ser a mais especial." actionLabel="Criar memória" onAction={onNew} />}
    </ScrapbookScreen>
  );
}
