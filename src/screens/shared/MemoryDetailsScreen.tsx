import React, { useEffect, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation, useRoute, type NavigationProp, type ParamListBase, type RouteProp } from '@react-navigation/native';
import { ConfirmationModal, EmptyScrapbook, JournalHeader, LoadingScrapbook, PaperCard, PostageStamp, PrimaryButton, ScrapbookScreen, SecondaryButton, StarRating, TravelStamp } from '../../components';
import { useAuth } from '../../contexts/AuthContext';
import { getMemory, removeMemory, reportMemory } from '../../services/memoryService';
import { colors, spacing } from '../../theme/palette';
import type { Comment, Memory } from '../../types';
import { friendlyFirebaseError } from '../../utils/firebaseErrors';
import { formatCurrency, formatDate } from '../../utils/format';
import { createComment, subscribeCommentLikes, subscribeComments, subscribeLikes, toggleCommentLike, toggleLike } from '../../services/socialService';

type MemoryRoute = RouteProp<{ MemoryDetails: { memoryId: string } }, 'MemoryDetails'>;

function CommentRow({ comment, viewerId, reply, openProfile, nested = false }: { comment: Comment; viewerId?: string; reply: (comment: Comment) => void; openProfile: (userId: string) => void; nested?: boolean }) {
  const [likes, setLikes] = useState(0); const [liked, setLiked] = useState(false);
  useEffect(() => subscribeCommentLikes(comment.id, viewerId, (count, value) => { setLikes(count); setLiked(value); }), [comment.id, viewerId]);
  const changeLike = () => {
    if (!viewerId) return;
    toggleCommentLike(comment.id, viewerId, liked).catch(() => undefined);
  };
  return <View style={[styles.comment, nested && styles.replyComment]}><Image source={comment.authorPhotoUrl ? { uri: comment.authorPhotoUrl } : require('../../../assets/icon.png')} style={styles.commentAvatar} /><View style={styles.commentContent}><Pressable onPress={() => openProfile(comment.authorId)} hitSlop={8}><Text style={styles.commentUsername}>@{comment.authorUsername}</Text></Pressable><Text style={styles.commentText}>{comment.text}</Text><View style={styles.commentActions}><Pressable onPress={changeLike}><Text style={[styles.commentAction, liked && styles.commentLiked]}>{liked ? '♥' : '♡'} {likes || ''}</Text></Pressable><Pressable onPress={() => reply(comment)}><Text style={styles.commentAction}>Responder</Text></Pressable></View></View></View>;
}

export function MemoryDetailsScreen() {
  const { params } = useRoute<MemoryRoute>(); const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const { account } = useAuth(); const [memory, setMemory] = useState<Memory | null>(null);
  const [loading, setLoading] = useState(true); const [confirmDelete, setConfirmDelete] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]); const [commentText, setCommentText] = useState(''); const [commenting, setCommenting] = useState(false);
  const [replyingTo, setReplyingTo] = useState<Comment | null>(null);
  const [reporting, setReporting] = useState(false);
  const [likeCount, setLikeCount] = useState(0); const [liked, setLiked] = useState(false); const [liking, setLiking] = useState(false);
  useEffect(() => { getMemory(params.memoryId).then(setMemory).finally(() => setLoading(false)); }, [params.memoryId]);
  useEffect(() => subscribeComments(params.memoryId, setComments, () => undefined), [params.memoryId]);
  useEffect(() => subscribeLikes(params.memoryId, account?.uid, (count, isLiked) => { setLikeCount(count); setLiked(isLiked); }, () => undefined), [params.memoryId, account?.uid]);
  if (loading) return <ScrapbookScreen><LoadingScrapbook /></ScrapbookScreen>;
  if (!memory) return <ScrapbookScreen><EmptyScrapbook title="Memória não encontrada" message="Esta página não está mais no álbum." /></ScrapbookScreen>;
  const isOwner = account?.uid === memory.userId;
  const deleteItem = async () => {
    try { await removeMemory(memory.id); setConfirmDelete(false); navigation.goBack(); }
    catch (error) { Alert.alert('Não foi possível excluir', friendlyFirebaseError(error)); }
  };
  const sendComment = async () => { if (!account || !commentText.trim() || commenting) return; setCommenting(true); try { await createComment(memory, account, commentText, replyingTo?.id ?? null); setCommentText(''); setReplyingTo(null); } catch (error) { Alert.alert('Comentário', friendlyFirebaseError(error)); } finally { setCommenting(false); } };
  const sendReport = async () => { if (!account || reporting) return; setReporting(true); try { await reportMemory(memory.id, account.uid, 'Conteúdo inadequado'); Alert.alert('Denúncia recebida', 'Obrigado. Sua denúncia foi registrada. Ao atingir cinco denúncias, a publicação será encaminhada automaticamente para análise da administração.'); } catch (error) { Alert.alert('Denúncia', friendlyFirebaseError(error)); } finally { setReporting(false); } };
  const changeLike = async () => { if (!account || liking) return; setLiking(true); try { await toggleLike(memory, account, liked); } catch (error) { Alert.alert('Curtida', friendlyFirebaseError(error)); } finally { setLiking(false); } };
  return (
    <ScrapbookScreen>
      <JournalHeader eyebrow={formatDate(memory.travelDate)} title={memory.title} subtitle={memory.placeName} />
      <PaperCard style={styles.memoryBlock}>
      <Pressable onPress={() => navigation.navigate('PublicProfile', { userId: memory.userId })} style={styles.author}><Image source={memory.authorPhotoUrl ? { uri: memory.authorPhotoUrl } : require('../../../assets/icon.png')} style={styles.avatar} /><Text style={styles.authorUsername}>@{memory.authorUsername || memory.authorName}</Text></Pressable>
      <View style={styles.badges}><PostageStamp label={memory.mood || 'Memória'} /><TravelStamp label={memory.weather || 'Clima não informado'} /></View>
      <StarRating value={memory.rating} readonly />
      <Pressable onPress={changeLike} disabled={liking} style={[styles.likeButton, liked && styles.likeButtonActive]} accessibilityRole="button" accessibilityLabel={liked ? 'Descurtir memória' : 'Curtir memória'}><Text style={[styles.likeIcon, liked && styles.likeIconActive]}>{liked ? '♥' : '♡'}</Text><Text style={[styles.likeText, liked && styles.likeTextActive]}>{liked ? 'Curtido' : 'Curtir'} · {likeCount}</Text></Pressable>
      {memory.photoUrls.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photos}>{memory.photoUrls.map((url) => <Image key={url} source={{ uri: url }} style={styles.photo} />)}</ScrollView> : null}
      <View style={styles.contentSection}><Text style={styles.sectionTitle}>O que aconteceu</Text><Text style={styles.story}>{memory.story}</Text></View>
      <View style={styles.contentSection}><Text style={styles.sectionTitle}>Detalhes do dia</Text>
        <Text style={styles.detail}>Gastos aproximados: {formatCurrency(memory.estimatedCost)}</Text>
      </View>
      {memory.learnings ? <View style={styles.contentSection}><Text style={styles.sectionTitle}>O que ficou comigo</Text><Text style={styles.story}>{memory.learnings}</Text></View> : null}
      </PaperCard>
      <View style={styles.commentsSection}><Text style={styles.commentsTitle}>Comentários · {comments.length}</Text>{replyingTo ? <View style={styles.replyingBanner}><Text style={styles.replyingText}>Respondendo a @{replyingTo.authorUsername}</Text><Pressable onPress={() => setReplyingTo(null)}><Text style={styles.cancelReply}>Cancelar</Text></Pressable></View> : null}<View style={styles.commentForm}>{account ? <Image source={account.photoUrl ? { uri: account.photoUrl } : require('../../../assets/icon.png')} style={styles.commentAvatar} /> : null}<View style={styles.commentComposer}><TextInput value={commentText} onChangeText={setCommentText} placeholder={replyingTo ? `Responder a @${replyingTo.authorUsername}...` : 'Escreva um comentário...'} placeholderTextColor={colors.inkSoft} multiline style={styles.commentInput} /><Pressable onPress={sendComment} disabled={!commentText.trim() || commenting} style={[styles.sendButton, (!commentText.trim() || commenting) && styles.sendDisabled]}><Text style={styles.sendText}>{commenting ? '...' : 'Enviar'}</Text></Pressable></View></View>{comments.filter((item) => !item.parentCommentId).map((comment) => <View key={comment.id}><CommentRow comment={comment} viewerId={account?.uid} reply={setReplyingTo} openProfile={(userId) => navigation.navigate('PublicProfile', { userId })} />{comments.filter((item) => item.parentCommentId === comment.id).map((reply) => <CommentRow key={reply.id} comment={reply} viewerId={account?.uid} reply={() => setReplyingTo(comment)} openProfile={(userId) => navigation.navigate('PublicProfile', { userId })} nested />)}</View>)}</View>
      {account && !isOwner && account.role === 'user' ? <SecondaryButton label={reporting ? 'Enviando...' : 'Denunciar publicação'} onPress={sendReport} disabled={reporting} /> : null}
      {isOwner ? <View style={styles.actions}><PrimaryButton label="Editar memória" onPress={() => navigation.navigate('EditMemory', { memoryId: memory.id })} /><SecondaryButton label="Excluir memória" onPress={() => setConfirmDelete(true)} /></View> : null}
      <ConfirmationModal visible={confirmDelete} title="Retirar esta memória do álbum?" message="A exclusão é permanente e não poderá ser desfeita." confirmLabel="Excluir" destructive onCancel={() => setConfirmDelete(false)} onConfirm={deleteItem} />
    </ScrapbookScreen>
  );
}

const styles = StyleSheet.create({
  memoryBlock: { gap: spacing.lg, padding: spacing.lg, borderRadius: 14 }, author: { flexDirection: 'row', alignItems: 'center', gap: 9 }, avatar: { width: 36, height: 36, borderRadius: 18 }, authorUsername: { color: colors.mossDark, fontWeight: '800' }, badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }, photos: { gap: spacing.md }, photo: { width: 270, height: 230, borderWidth: 8, borderColor: colors.paperLight, borderRadius: 4 }, contentSection: { gap: 8, paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.line }, sectionTitle: { color: colors.ink, fontSize: 19, fontWeight: '800' }, story: { color: colors.ink, lineHeight: 24, fontSize: 15 }, detail: { color: colors.inkSoft, lineHeight: 23 }, actions: { gap: spacing.md }, commentsSection: { backgroundColor: colors.paperLight, borderRadius: 14, padding: spacing.lg, gap: spacing.md, borderWidth: 1, borderColor: colors.line }, commentsTitle: { color: colors.ink, fontSize: 22, fontWeight: '800' }, replyingBanner: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: colors.sage, borderRadius: 8, padding: 9 }, replyingText: { color: colors.mossDark, fontWeight: '700' }, cancelReply: { color: colors.wine, fontWeight: '800' }, commentForm: { flexDirection: 'row', alignItems: 'flex-end', gap: 9, marginBottom: spacing.md }, commentComposer: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', minHeight: 48, borderRadius: 24, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper, paddingLeft: 15, paddingRight: 5, paddingVertical: 5 }, commentInput: { flex: 1, maxHeight: 100, minHeight: 36, color: colors.ink, paddingVertical: 8 }, sendButton: { height: 36, paddingHorizontal: 13, borderRadius: 18, backgroundColor: colors.moss, alignItems: 'center', justifyContent: 'center' }, sendDisabled: { opacity: .4 }, sendText: { color: colors.paperLight, fontWeight: '800', fontSize: 12 }, comment: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, marginBottom: 14 }, replyComment: { marginLeft: 34 }, commentAvatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.sage }, commentContent: { flex: 1, backgroundColor: colors.paper, borderRadius: 14, borderTopLeftRadius: 4, paddingHorizontal: 13, paddingVertical: 10 }, commentUsername: { color: colors.mossDark, fontWeight: '800', fontSize: 12 }, commentText: { color: colors.ink, marginTop: 3, lineHeight: 19 }, commentActions: { flexDirection: 'row', gap: 18, marginTop: 8 }, commentAction: { color: colors.inkSoft, fontSize: 12, fontWeight: '700' }, commentLiked: { color: colors.wine },
likeButton: { minHeight: 46, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, borderRadius: 23, borderWidth: 1, borderColor: colors.moss, backgroundColor: colors.paperLight }, likeButtonActive: { backgroundColor: colors.wine, borderColor: colors.wine }, likeIcon: { color: colors.wine, fontSize: 24 }, likeIconActive: { color: colors.paperLight }, likeText: { color: colors.mossDark, fontWeight: '800' }, likeTextActive: { color: colors.paperLight },
});
