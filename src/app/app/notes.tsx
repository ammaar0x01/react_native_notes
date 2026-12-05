// import React, { useState, useEffect, useRef } from 'react';
// import {
//   StyleSheet,
//   Text,
//   View,
//   TextInput,
//   TouchableOpacity,
//   Modal,
//   KeyboardAvoidingView,
//   Platform,
//   Alert,
//   useWindowDimensions,
//   ScrollView,
//   Pressable,
// } from 'react-native';
// import { Ionicons } from '@expo/vector-icons';
// import AsyncStorage from '@react-native-async-storage/async-storage';
// import Head from 'expo-router/head';
// import {
//   ExpoSpeechRecognitionModule,
//   useSpeechRecognitionEvent,
// } from 'expo-speech-recognition';

// import { HorizontalScrollBar } from '@/components/text-helpers';

// const STORAGE_KEY = '@notes_app_data';
// const FOLDERS_STORAGE_KEY = '@notes_app_folders';

// const PREFERRED_LANG = 'en-ZA';
// const FALLBACK_LANG = 'en-US';

// const COLORS = {
//   bg: '#0F1115',
//   surface: '#1A1D24',
//   surfaceElevated: '#242832',
//   border: '#2E3340',
//   textPrimary: '#FFFFFF',
//   textSecondary: '#9CA3AF',
//   textMuted: '#6B7280',
//   accent: '#F59E0B',
//   accentText: '#111827',
//   danger: '#EF4444',
// };

// interface Note {
//   id: string;
//   title: string;
//   content: string;
//   updatedAt: string;
//   folderId?: string | null;
// }

// interface Folder {
//   id: string;
//   name: string;
//   icon: keyof typeof Ionicons.glyphMap;
//   isPredefined?: boolean;
// }

// const PREDEFINED_FOLDERS: Folder[] = [
//   { id: 'favourites', name: 'Favourites', icon: 'star', isPredefined: true },
//   { id: 'ideas', name: 'Ideas', icon: 'bulb', isPredefined: true },
// ];

// export default function NotesScreen() {
//   const [notes, setNotes] = useState<Note[]>([]);
//   const [folders, setFolders] = useState<Folder[]>(PREDEFINED_FOLDERS);
//   const [selectedFolderId, setSelectedFolderId] = useState<string>('all');

//   const [searchQuery, setSearchQuery] = useState<string>('');
//   const [modalVisible, setModalVisible] = useState<boolean>(false);
//   const [currentNoteId, setCurrentNoteId] = useState<string | null>(null);
//   const [title, setTitle] = useState<string>('');
//   const [content, setContent] = useState<string>('');
//   const [noteFolderId, setNoteFolderId] = useState<string | null>(null);

//   // Speech-to-Text state & refs
//   const [isListening, setIsListening] = useState<boolean>(false);
//   const baseContentRef = useRef<string>('');
//   const webRecognitionRef = useRef<any>(null);
//   const activeLangRef = useRef<string>(PREFERRED_LANG);

//   // Folder Create/Edit Modal State
//   const [folderModalVisible, setFolderModalVisible] = useState<boolean>(false);
//   const [editingFolder, setEditingFolder] = useState<Folder | null>(null);
//   const [folderNameInput, setFolderNameInput] = useState<string>('');

//   const { width, height } = useWindowDimensions();
//   const horizontalPadding = width >= 768 ? 40 : 20;
//   const noteModalMaxHeight = Math.min(height * 0.85, 680);
//   const noteBodyHeight = Math.min(Math.max(height * 0.3, 170), 320);

//   useEffect(() => {
//     loadData();
//   }, []);

//   useSpeechRecognitionEvent('start', () => {
//     setIsListening(true);
//   });

//   useSpeechRecognitionEvent('end', () => {
//     setIsListening(false);
//   });

//   useSpeechRecognitionEvent('result', (event) => {
//     const transcript = event.results[0]?.transcript?.trim();
//     if (!transcript) return;

//     const prefix = baseContentRef.current.trim();
//     setContent(prefix ? `${prefix} ${transcript}` : transcript);
//   });

//   useSpeechRecognitionEvent('error', (event) => {
//     console.warn('Speech recognition error:', event.error, event.message);

//     // Retry once with fallback locale if native recognizer rejects en-ZA
//     if (
//       Platform.OS !== 'web' &&
//       activeLangRef.current === PREFERRED_LANG &&
//       (event.error === 'language-not-supported' ||
//         event.message?.toLowerCase().includes('language'))
//     ) {
//       activeLangRef.current = FALLBACK_LANG;
//       ExpoSpeechRecognitionModule.start({
//         lang: FALLBACK_LANG,
//         interimResults: true,
//         continuous: true,
//       });
//       return;
//     }

//     setIsListening(false);
//     const message =
//       event.message || 'Could not capture speech. Check microphone permissions.';
//     if (Platform.OS === 'web') {
//       window.alert(message);
//     } else {
//       Alert.alert('Speech Recognition', message);
//     }
//   });

//   const resolveNativeLocale = async (): Promise<string> => {
//     try {
//       if (typeof ExpoSpeechRecognitionModule.getSupportedLocales === 'function') {
//         const result = await ExpoSpeechRecognitionModule.getSupportedLocales({});
//         const supported = [
//           ...(result?.locales ?? []),
//           ...(result?.installedLocales ?? []),
//         ].map((loc) => loc.toLowerCase().replace('_', '-'));

//         if (supported.length > 0 && !supported.includes(PREFERRED_LANG.toLowerCase())) {
//           return FALLBACK_LANG;
//         }
//       }
//     } catch (error) {
//       console.warn('Could not query supported locales, trying en-ZA first:', error);
//     }
//     return PREFERRED_LANG;
//   };

//   const startWebRecognition = (
//     SpeechRecognitionCtor: any,
//     lang: string,
//     allowFallback: boolean
//   ) => {
//     try {
//       const recognition = new SpeechRecognitionCtor();
//       recognition.lang = lang;
//       recognition.interimResults = true;
//       recognition.continuous = true;
//       activeLangRef.current = lang;

//       recognition.onstart = () => setIsListening(true);
//       recognition.onend = () => setIsListening(false);

//       recognition.onerror = (event: any) => {
//         console.warn(`Web speech error (${lang}):`, event?.error);

//         if (
//           allowFallback &&
//           lang === PREFERRED_LANG &&
//           event?.error === 'language-not-supported'
//         ) {
//           startWebRecognition(SpeechRecognitionCtor, FALLBACK_LANG, false);
//           return;
//         }

//         setIsListening(false);
//         window.alert(
//           'Could not capture speech. Check microphone permissions and HTTPS.'
//         );
//       };

//       recognition.onresult = (event: any) => {
//         const transcript = Array.from(event.results || [])
//           .map((res: any) => res?.[0]?.transcript || '')
//           .join(' ')
//           .trim();
//         if (!transcript) return;

//         const prefix = baseContentRef.current.trim();
//         setContent(prefix ? `${prefix} ${transcript}` : transcript);
//       };

//       webRecognitionRef.current = recognition;
//       recognition.start();
//     } catch (error) {
//       if (allowFallback && lang === PREFERRED_LANG) {
//         startWebRecognition(SpeechRecognitionCtor, FALLBACK_LANG, false);
//         return;
//       }
//       console.error('Failed to start web speech recognition:', error);
//       setIsListening(false);
//       window.alert('Unable to start speech-to-text in this browser.');
//     }
//   };

//   const stopDictation = () => {
//     try {
//       if (Platform.OS === 'web') {
//         webRecognitionRef.current?.stop();
//       } else {
//         ExpoSpeechRecognitionModule.stop();
//       }
//     } catch (error) {
//       console.error('Failed to stop speech recognition:', error);
//     } finally {
//       setIsListening(false);
//     }
//   };

//   const handleToggleDictation = async () => {
//     if (isListening) {
//       stopDictation();
//       return;
//     }

//     if (Platform.OS === 'web') {
//       const SpeechRecognitionCtor =
//         (window as any).SpeechRecognition ||
//         (window as any).webkitSpeechRecognition;

//       if (!SpeechRecognitionCtor) {
//         window.alert(
//           'Speech recognition is not supported in this browser. Try Chrome, Edge, or Safari.'
//         );
//         return;
//       }

//       baseContentRef.current = content;
//       startWebRecognition(SpeechRecognitionCtor, PREFERRED_LANG, true);
//       return;
//     }

//     try {
//       const permission =
//         await ExpoSpeechRecognitionModule.requestPermissionsAsync();
//       if (!permission.granted) {
//         Alert.alert(
//           'Permission Required',
//           'Microphone and speech recognition permissions are required to dictate notes.'
//         );
//         return;
//       }

//       const selectedLang = await resolveNativeLocale();
//       activeLangRef.current = selectedLang;
//       baseContentRef.current = content;

//       ExpoSpeechRecognitionModule.start({
//         lang: selectedLang,
//         interimResults: true,
//         continuous: true,
//       });
//     } catch (error) {
//       console.error('Failed to start speech recognition:', error);
//       Alert.alert('Error', 'Unable to start speech-to-text on this device.');
//     }
//   };

//   const loadData = async () => {
//     try {
//       const [storedNotes, storedFolders] = await Promise.all([
//         AsyncStorage.getItem(STORAGE_KEY),
//         AsyncStorage.getItem(FOLDERS_STORAGE_KEY),
//       ]);

//       if (storedNotes !== null) {
//         setNotes(JSON.parse(storedNotes) as Note[]);
//       }

//       if (storedFolders !== null) {
//         const customFolders = JSON.parse(storedFolders) as Folder[];
//         setFolders([...PREDEFINED_FOLDERS, ...customFolders]);
//       }
//     } catch (error) {
//       console.error('Failed to load notes or folders.', error);
//     }
//   };

//   const saveNotesToStorage = async (updatedNotes: Note[]) => {
//     try {
//       await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedNotes));
//       setNotes(updatedNotes);
//     } catch (error) {
//       console.error('Failed to save notes.', error);
//     }
//   };

//   const saveCustomFoldersToStorage = async (allFolders: Folder[]) => {
//     try {
//       const customOnly = allFolders.filter((f) => !f.isPredefined);
//       await AsyncStorage.setItem(FOLDERS_STORAGE_KEY, JSON.stringify(customOnly));
//       setFolders(allFolders);
//     } catch (error) {
//       console.error('Failed to save folders.', error);
//     }
//   };

//   const openCreateFolderModal = () => {
//     setEditingFolder(null);
//     setFolderNameInput('');
//     setFolderModalVisible(true);
//   };

//   const openEditFolderModal = (folder: Folder) => {
//     if (folder.isPredefined) return;
//     setEditingFolder(folder);
//     setFolderNameInput(folder.name);
//     setFolderModalVisible(true);
//   };

//   const closeFolderModal = () => {
//     setFolderModalVisible(false);
//     setEditingFolder(null);
//     setFolderNameInput('');
//   };

//   const handleSaveFolder = async () => {
//     const trimmed = folderNameInput.trim();
//     if (!trimmed) {
//       if (Platform.OS === 'web') {
//         window.alert('Folder name cannot be empty.');
//       } else {
//         Alert.alert('Validation', 'Folder name cannot be empty.');
//       }
//       return;
//     }

//     const duplicate = folders.some(
//       (f) => f.name.toLowerCase() === trimmed.toLowerCase() && f.id !== editingFolder?.id
//     );
//     if (duplicate) {
//       if (Platform.OS === 'web') {
//         window.alert('A folder with this name already exists.');
//       } else {
//         Alert.alert('Duplicate', 'A folder with this name already exists.');
//       }
//       return;
//     }

//     if (editingFolder) {
//       const updatedFolders = folders.map((f) =>
//         f.id === editingFolder.id ? { ...f, name: trimmed } : f
//       );
//       await saveCustomFoldersToStorage(updatedFolders);
//     } else {
//       const newFolder: Folder = {
//         id: `folder_${Date.now()}`,
//         name: trimmed,
//         icon: 'folder',
//         isPredefined: false,
//       };
//       await saveCustomFoldersToStorage([...folders, newFolder]);
//       setSelectedFolderId(newFolder.id);
//     }

//     closeFolderModal();
//   };

//   const handleDeleteFolder = (folder: Folder) => {
//     if (folder.isPredefined) return;

//     const performDelete = async () => {
//       const updatedFolders = folders.filter((f) => f.id !== folder.id);
//       await saveCustomFoldersToStorage(updatedFolders);

//       const updatedNotes = notes.map((n) =>
//         n.folderId === folder.id ? { ...n, folderId: null } : n
//       );
//       await saveNotesToStorage(updatedNotes);

//       if (selectedFolderId === folder.id) {
//         setSelectedFolderId('all');
//       }
//     };

//     if (Platform.OS === 'web') {
//       const confirmed = window.confirm(
//         `Delete folder "${folder.name}"? Notes inside will remain in All Notes.`
//       );
//       if (confirmed) performDelete();
//     } else {
//       Alert.alert(
//         'Delete Folder',
//         `Delete "${folder.name}"? Notes inside will remain in All Notes.`,
//         [
//           { text: 'Cancel', style: 'cancel' },
//           { text: 'Delete', style: 'destructive', onPress: performDelete },
//         ]
//       );
//     }
//   };

//   const handleSaveNote = () => {
//     if (isListening) {
//       stopDictation();
//     }

//     if (!title.trim() && !content.trim()) {
//       if (Platform.OS === 'web') {
//         window.alert('Note cannot be empty.');
//       } else {
//         Alert.alert('Validation', 'Note cannot be empty.');
//       }
//       return;
//     }

//     const timestamp = new Date().toLocaleString();

//     if (currentNoteId) {
//       const updatedNotes: Note[] = notes.map((note) =>
//         note.id === currentNoteId
//           ? {
//               ...note,
//               title: title.trim() || 'Untitled Note',
//               content: content.trim(),
//               updatedAt: timestamp,
//               folderId: noteFolderId,
//             }
//           : note
//       );
//       saveNotesToStorage(updatedNotes);
//     } else {
//       const newNote: Note = {
//         id: Date.now().toString(),
//         title: title.trim() || 'Untitled Note',
//         content: content.trim(),
//         updatedAt: timestamp,
//         folderId: noteFolderId,
//       };
//       saveNotesToStorage([newNote, ...notes]);
//     }

//     closeModal();
//   };

//   const handleDeleteNote = (id: string) => {
//     if (Platform.OS === 'web') {
//       const confirmed = window.confirm('Are you sure you want to delete this note?');
//       if (confirmed) {
//         const updatedNotes: Note[] = notes.filter((note) => note.id !== id);
//         saveNotesToStorage(updatedNotes);
//       }
//     } else {
//       Alert.alert('Delete Note', 'Are you sure you want to delete this note?', [
//         { text: 'Cancel', style: 'cancel' },
//         {
//           text: 'Delete',
//           style: 'destructive',
//           onPress: () => {
//             const updatedNotes: Note[] = notes.filter((note) => note.id !== id);
//             saveNotesToStorage(updatedNotes);
//           },
//         },
//       ]);
//     }
//   };

//   const openModalForEdit = (note: Note) => {
//     setCurrentNoteId(note.id);
//     setTitle(note.title);
//     setContent(note.content);
//     setNoteFolderId(note.folderId ?? null);
//     setModalVisible(true);
//   };

//   const openModalForCreate = () => {
//     setCurrentNoteId(null);
//     setTitle('');
//     setContent('');
//     setNoteFolderId(selectedFolderId === 'all' ? null : selectedFolderId);
//     setModalVisible(true);
//   };

//   const closeModal = () => {
//     if (isListening) {
//       stopDictation();
//     }
//     setModalVisible(false);
//     setCurrentNoteId(null);
//     setTitle('');
//     setContent('');
//     setNoteFolderId(null);
//   };

//   const filteredNotes = notes.filter((note) => {
//     const matchesFolder =
//       selectedFolderId === 'all' || note.folderId === selectedFolderId;
//     const matchesSearch =
//       note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
//       note.content.toLowerCase().includes(searchQuery.toLowerCase());
//     return matchesFolder && matchesSearch;
//   });

//   const getFolderById = (id?: string | null) =>
//     folders.find((f) => f.id === id);

//   const activeFolderObj = folders.find((f) => f.id === selectedFolderId);

//   return (
//     <>
//       <Head>
//         <title>My Notes</title>
//       </Head>

//       <KeyboardAvoidingView
//         behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
//         style={[styles.outerContainer, { paddingHorizontal: horizontalPadding }]}
//       >
//         <ScrollView
//           contentContainerStyle={styles.scrollContent}
//           showsVerticalScrollIndicator={false}
//         >
//           <View style={styles.contentWrapper}>
//             <View style={styles.headerContainer}>
//               <View style={{ flex: 1 }}>
//                 <Text style={styles.headerTitle}>My Notes</Text>
//                 <Text style={styles.headerSubtitle}>
//                   Organize your notes and ideas
//                 </Text>
//               </View>

//               <View style={styles.countBadge}>
//                 <Text style={styles.noteCount}>
//                   {filteredNotes.length}{' '}
//                   {filteredNotes.length === 1 ? 'note' : 'notes'}
//                 </Text>
//               </View>
//             </View>

//             <View style={styles.foldersSection}>
//               <ScrollView
//                 horizontal
//                 showsHorizontalScrollIndicator={false}
//                 contentContainerStyle={styles.foldersScrollContent}
//               >
//                 <TouchableOpacity
//                   style={[
//                     styles.folderChip,
//                     selectedFolderId === 'all' && styles.folderChipActive,
//                   ]}
//                   onPress={() => setSelectedFolderId('all')}
//                 >
//                   <Ionicons
//                     name="layers-outline"
//                     size={16}
//                     color={
//                       selectedFolderId === 'all'
//                         ? COLORS.accentText
//                         : COLORS.textSecondary
//                     }
//                   />
//                   <Text
//                     style={[
//                       styles.folderChipText,
//                       selectedFolderId === 'all' && styles.folderChipTextActive,
//                     ]}
//                   >
//                     All ({notes.length})
//                   </Text>
//                 </TouchableOpacity>

//                 {folders.map((folder) => {
//                   const isSelected = selectedFolderId === folder.id;
//                   const count = notes.filter((n) => n.folderId === folder.id).length;
//                   const isFavourites = folder.id === 'favourites';

//                   return (
//                     <TouchableOpacity
//                       key={folder.id}
//                       style={[
//                         styles.folderChip,
//                         isSelected && styles.folderChipActive,
//                       ]}
//                       onPress={() => setSelectedFolderId(folder.id)}
//                     >
//                       {isFavourites ? (
//                         <Ionicons
//                           name="star"
//                           size={16}
//                           color={isSelected ? COLORS.accentText : COLORS.accent}
//                         />
//                       ) : (
//                         <Text
//                           style={[
//                             styles.folderChipText,
//                             isSelected && styles.folderChipTextActive,
//                           ]}
//                         >
//                           {folder.name} ({count})
//                         </Text>
//                       )}

//                       {!folder.isPredefined && (
//                         <View style={styles.folderChipActions}>
//                           <TouchableOpacity
//                             onPress={() => openEditFolderModal(folder)}
//                             hitSlop={6}
//                             style={styles.folderMiniAction}
//                           >
//                             <Ionicons
//                               name="pencil"
//                               size={13}
//                               color={
//                                 isSelected ? COLORS.accentText : COLORS.textSecondary
//                               }
//                             />
//                           </TouchableOpacity>
//                           <TouchableOpacity
//                             onPress={() => handleDeleteFolder(folder)}
//                             hitSlop={6}
//                             style={styles.folderMiniAction}
//                           >
//                             <Ionicons
//                               name="trash"
//                               size={13}
//                               color={isSelected ? COLORS.accentText : COLORS.danger}
//                             />
//                           </TouchableOpacity>
//                         </View>
//                       )}
//                     </TouchableOpacity>
//                   );
//                 })}

//                 <TouchableOpacity
//                   style={styles.addFolderChip}
//                   onPress={openCreateFolderModal}
//                 >
//                   <Ionicons name="add" size={16} color={COLORS.accent} />
//                   <Text style={styles.addFolderChipText}>New Folder</Text>
//                 </TouchableOpacity>
//               </ScrollView>
//             </View>

//             <View style={styles.searchContainer}>
//               <Ionicons
//                 name="search"
//                 size={20}
//                 color={COLORS.accent}
//                 style={styles.searchIcon}
//               />
//               <TextInput
//                 style={styles.searchInput}
//                 placeholder={
//                   activeFolderObj
//                     ? `Search in ${activeFolderObj.name}...`
//                     : 'Search all notes...'
//                 }
//                 placeholderTextColor={COLORS.textMuted}
//                 value={searchQuery}
//                 onChangeText={setSearchQuery}
//               />
//               {searchQuery.length > 0 && (
//                 <TouchableOpacity onPress={() => setSearchQuery('')}>
//                   <Ionicons name="close-circle" size={18} color={COLORS.textSecondary} />
//                 </TouchableOpacity>
//               )}
//             </View>

//             {filteredNotes.length === 0 ? (
//               <View style={styles.emptyContainer}>
//                 <Ionicons
//                   name="pencil"
//                   size={64}
//                   color={COLORS.border}
//                 />
//                 <Text style={styles.emptyText}>
//                   {activeFolderObj
//                     ? `No notes in "${activeFolderObj.name}"`
//                     : 'No notes found'}
//                 </Text>
//                 <Text style={styles.emptySubtext}>
//                   Tap the + button below to add a note.
//                 </Text>
//               </View>
//             ) : (
//               <View style={styles.listContainer}>
//                 {filteredNotes.map((item) => {
//                   const assignedFolder = getFolderById(item.folderId);

//                   return (
//                     <TouchableOpacity
//                       key={item.id}
//                       style={styles.noteCard}
//                       activeOpacity={0.75}
//                       onPress={() => openModalForEdit(item)}
//                     >
//                       <View style={styles.noteContentContainer}>
//                         <Text style={styles.noteTitle} numberOfLines={1}>
//                           {item.title}
//                         </Text>

//                         <Text style={styles.noteSnippet} numberOfLines={2}>
//                           {item.content}
//                         </Text>
//                         <Text style={styles.noteDate}>{item.updatedAt}</Text>
//                       </View>

//                       <View style={styles.noteRightActions}>
//                         {assignedFolder ? (
//                           <View style={styles.noteFolderBadge}>
//                             <Ionicons
//                               name={assignedFolder.icon}
//                               size={11}
//                               color={COLORS.accent}
//                             />
//                             <Text style={styles.noteFolderBadgeText}>
//                               {assignedFolder.name}
//                             </Text>
//                           </View>
//                         ) : (
//                           <View style={styles.badgePlaceholder} />
//                         )}

//                         <TouchableOpacity
//                           style={styles.deleteButton}
//                           onPress={() => handleDeleteNote(item.id)}
//                           hitSlop={6}
//                         >
//                           <Ionicons name="trash-outline" size={20} color={COLORS.danger} />
//                         </TouchableOpacity>
//                       </View>
//                     </TouchableOpacity>
//                   );
//                 })}
//               </View>
//             )}
//           </View>
//         </ScrollView>

//         <TouchableOpacity
//           style={styles.fab}
//           activeOpacity={0.85}
//           onPress={openModalForCreate}
//         >
//           <Ionicons name="add" size={28} color={COLORS.accentText} />
//         </TouchableOpacity>

//         {/* Add/Edit Note Bottom Sheet Overlay */}
//         <Modal
//           animationType="slide"
//           transparent={true}
//           visible={modalVisible}
//           onRequestClose={closeModal}
//         >
//           <KeyboardAvoidingView
//             behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
//             style={styles.modalOverlay}
//           >
//             <Pressable style={styles.modalBackdrop} onPress={closeModal} />

//             <View style={[styles.modalContent, { maxHeight: noteModalMaxHeight }]}>
//               <View style={styles.sheetHandle} />

//               <View style={styles.modalHeader}>
//                 <Text style={styles.modalHeaderTitle}>
//                   {currentNoteId ? 'Edit Note' : 'New Note'}
//                 </Text>

//                 <View style={styles.modalHeaderActions}>
//                   <TouchableOpacity
//                     style={[
//                       styles.micButton,
//                       isListening && styles.micButtonActive,
//                     ]}
//                     onPress={handleToggleDictation}
//                   >
//                     <Ionicons
//                       name={isListening ? 'stop' : 'mic'}
//                       size={16}
//                       color={isListening ? COLORS.textPrimary : COLORS.accentText}
//                     />
//                     <Text
//                       style={[
//                         styles.micButtonText,
//                         isListening && styles.micButtonTextActive,
//                       ]}
//                     >
//                       {isListening ? 'Stop' : 'Dictate'}
//                     </Text>
//                   </TouchableOpacity>

//                   <TouchableOpacity onPress={closeModal}>
//                     <Ionicons name="close" size={24} color={COLORS.textSecondary} />
//                   </TouchableOpacity>
//                 </View>
//               </View>

//               <View style={styles.folderSelectorWrapper}>
//                 <Text style={styles.folderSelectorLabel}>Folder:</Text>

//                 <View style={styles.folderScrollBounds}>
//                   <HorizontalScrollBar contentContainerStyle={styles.folderPillsRow}>
//                     <TouchableOpacity
//                       style={[
//                         styles.noteFolderPill,
//                         noteFolderId === null && styles.noteFolderPillActive,
//                       ]}
//                       onPress={() => setNoteFolderId(null)}
//                     >
//                       <Text
//                         style={[
//                           styles.noteFolderPillText,
//                           noteFolderId === null && styles.noteFolderPillTextActive,
//                         ]}
//                       >
//                         None
//                       </Text>
//                     </TouchableOpacity>

//                     {folders.map((folder) => {
//                       const active = noteFolderId === folder.id;
//                       const isFavourites = folder.id === 'favourites';

//                       return (
//                         <TouchableOpacity
//                           key={folder.id}
//                           style={[
//                             styles.noteFolderPill,
//                             active && styles.noteFolderPillActive,
//                           ]}
//                           onPress={() => setNoteFolderId(folder.id)}
//                         >
//                           {isFavourites ? (
//                             <Ionicons
//                               name="star"
//                               size={13}
//                               color={active ? COLORS.accentText : COLORS.accent}
//                             />
//                           ) : (
//                             <Text
//                               style={[
//                                 styles.noteFolderPillText,
//                                 active && styles.noteFolderPillTextActive,
//                               ]}
//                             >
//                               {folder.name}
//                             </Text>
//                           )}
//                         </TouchableOpacity>
//                       );
//                     })}
//                   </HorizontalScrollBar>
//                 </View>
//               </View>

//               <TextInput
//                 style={styles.inputTitle}
//                 placeholder="Title"
//                 placeholderTextColor={COLORS.textMuted}
//                 value={title}
//                 onChangeText={setTitle}
//               />

//               <TextInput
//                 style={[styles.inputBody, { height: noteBodyHeight }]}
//                 placeholder="Start typing or tap Dictate to speak your note..."
//                 placeholderTextColor={COLORS.textMuted}
//                 multiline
//                 scrollEnabled
//                 textAlignVertical="top"
//                 value={content}
//                 onChangeText={setContent}
//               />

//               <View style={styles.modalFooter}>
//                 <TouchableOpacity style={styles.cancelButton} onPress={closeModal}>
//                   <Text style={styles.cancelButtonText}>Cancel</Text>
//                 </TouchableOpacity>
//                 <TouchableOpacity style={styles.saveButton} onPress={handleSaveNote}>
//                   <Text style={styles.saveButtonText}>Save Note</Text>
//                 </TouchableOpacity>
//               </View>
//             </View>
//           </KeyboardAvoidingView>
//         </Modal>

//         {/* Create / Edit Folder Bottom Sheet Overlay */}
//         <Modal
//           animationType="slide"
//           transparent={true}
//           visible={folderModalVisible}
//           onRequestClose={closeFolderModal}
//         >
//           <KeyboardAvoidingView
//             behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
//             style={styles.modalOverlay}
//           >
//             <Pressable style={styles.modalBackdrop} onPress={closeFolderModal} />

//             <View style={styles.modalContent}>
//               <View style={styles.sheetHandle} />

//               <View style={styles.modalHeader}>
//                 <Text style={styles.modalHeaderTitle}>
//                   {editingFolder ? 'Rename Folder' : 'Create Folder'}
//                 </Text>
//                 <TouchableOpacity onPress={closeFolderModal}>
//                   <Ionicons name="close" size={24} color={COLORS.textSecondary} />
//                 </TouchableOpacity>
//               </View>

//               <TextInput
//                 style={styles.inputTitle}
//                 placeholder="Folder name (e.g. Bills, Savings Goals)"
//                 placeholderTextColor={COLORS.textMuted}
//                 value={folderNameInput}
//                 onChangeText={setFolderNameInput}
//                 autoFocus
//               />

//               <View style={styles.modalFooter}>
//                 <TouchableOpacity
//                   style={styles.cancelButton}
//                   onPress={closeFolderModal}
//                 >
//                   <Text style={styles.cancelButtonText}>Cancel</Text>
//                 </TouchableOpacity>
//                 <TouchableOpacity
//                   style={styles.saveButton}
//                   onPress={handleSaveFolder}
//                 >
//                   <Text style={styles.saveButtonText}>
//                     {editingFolder ? 'Update Folder' : 'Create Folder'}
//                   </Text>
//                 </TouchableOpacity>
//               </View>
//             </View>
//           </KeyboardAvoidingView>
//         </Modal>
//       </KeyboardAvoidingView>
//     </>
//   );
// }

// const styles = StyleSheet.create({
//   outerContainer: {
//     flex: 1,
//     backgroundColor: COLORS.bg,
//   },
//   scrollContent: {
//     paddingTop: 24,
//     paddingBottom: 120,
//   },
//   contentWrapper: {
//     width: '100%',
//     maxWidth: 800,
//     alignSelf: 'center',
//   },
//   headerContainer: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     marginBottom: 20,
//   },
//   headerTitle: {
//     marginTop: 20,
//     fontWeight: '400',
//     fontFamily: 'serif',
//     fontSize: 50,
//     color: COLORS.textPrimary,
//   },
//   headerSubtitle: {
//     fontSize: 14,
//     color: COLORS.textSecondary,
//     marginTop: 4,
//   },
//   countBadge: {
//     backgroundColor: COLORS.surface,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     paddingHorizontal: 12,
//     paddingVertical: 6,
//     borderRadius: 20,
//   },
//   noteCount: {
//     fontSize: 13,
//     fontWeight: '700',
//     color: COLORS.accent,
//   },
//   foldersSection: {
//     marginTop: 12,
//     marginBottom: 20,
//   },
//   foldersScrollContent: {
//     gap: 8,
//     paddingRight: 16,
//   },
//   folderChip: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 6,
//     backgroundColor: COLORS.surface,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     paddingHorizontal: 14,
//     paddingVertical: 8,
//     borderRadius: 20,
//   },
//   folderChipActive: {
//     backgroundColor: COLORS.accent,
//     borderColor: COLORS.accent,
//   },
//   folderChipText: {
//     fontSize: 13,
//     fontWeight: '700',
//     color: COLORS.textSecondary,
//   },
//   folderChipTextActive: {
//     color: COLORS.accentText,
//   },
//   folderChipActions: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 6,
//     marginLeft: 4,
//   },
//   folderMiniAction: {
//     padding: 2,
//   },
//   addFolderChip: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 4,
//     backgroundColor: COLORS.surfaceElevated,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     paddingHorizontal: 12,
//     paddingVertical: 8,
//     borderRadius: 20,
//   },
//   addFolderChipText: {
//     fontSize: 13,
//     fontWeight: '700',
//     color: COLORS.accent,
//   },
//   searchContainer: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: COLORS.surface,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     borderRadius: 12,
//     paddingHorizontal: 14,
//     paddingVertical: 10,
    
//     marginTop: 10, 
//     marginBottom: 30,
//   },
//   searchIcon: {
//     marginRight: 10,
//   },
//   searchInput: {
//     flex: 1,
//     fontSize: 15,
//     color: COLORS.textPrimary,
//     ...Platform.select({
//       web: {
//         outlineStyle: 'none',
//       } as any,
//     }),
//   },
//   emptyContainer: {
//     alignItems: 'center',
//     justifyContent: 'center',
//     paddingVertical: 60,
//     gap: 8,
//   },
//   emptyText: {
//     fontSize: 18,
//     fontWeight: '700',
//     color: COLORS.textPrimary,
//     marginTop: 8,
//   },
//   emptySubtext: {
//     fontSize: 14,
//     color: COLORS.textSecondary,
//   },
//   listContainer: {
//     gap: 12,
//   },
//   noteCard: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     backgroundColor: COLORS.surface,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     borderRadius: 14,
//     padding: 16,
//   },
//   noteContentContainer: {
//     flex: 1,
//     marginRight: 12,
//   },
//   noteTitle: {
//     fontSize: 17,
//     fontWeight: '700',
//     color: COLORS.textPrimary,
//     marginBottom: 4,
//   },
//   noteSnippet: {
//     fontSize: 14,
//     color: COLORS.textSecondary,
//     lineHeight: 20,
//     marginBottom: 8,
//   },
//   noteDate: {
//     fontSize: 12,
//     color: COLORS.textMuted,
//   },
//   noteRightActions: {
//     alignItems: 'flex-end',
//     justifyContent: 'space-between',
//   },
//   noteFolderBadge: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 4,
//     backgroundColor: COLORS.surfaceElevated,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     paddingHorizontal: 8,
//     paddingVertical: 4,
//     borderRadius: 8,
//   },
//   noteFolderBadgeText: {
//     fontSize: 11,
//     fontWeight: '700',
//     color: COLORS.accent,
//   },
//   badgePlaceholder: {
//     height: 22,
//   },
//   deleteButton: {
//     padding: 4,
//   },
//   fab: {
//     position: 'absolute',
//     right: 24,
//     bottom: 28,
//     width: 56,
//     height: 56,
//     borderRadius: 28,
//     backgroundColor: COLORS.accent,
//     alignItems: 'center',
//     justifyContent: 'center',
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 6 },
//     shadowOpacity: 0.35,
//     shadowRadius: 10,
//     elevation: 8,
//   },
//   modalOverlay: {
//     flex: 1,
//     backgroundColor: 'rgba(0, 0, 0, 0.75)',
//     justifyContent: 'flex-end',
//   },
//   modalBackdrop: {
//     ...StyleSheet.absoluteFill,
//   },
//   modalContent: {
//     backgroundColor: COLORS.surface,
//     borderTopLeftRadius: 24,
//     borderTopRightRadius: 24,
//     borderTopWidth: 1,
//     borderColor: COLORS.border,
//     paddingHorizontal: 20,
//     paddingTop: 12,
//     paddingBottom: Platform.OS === 'ios' ? 32 : 20,
//     width: '100%',
//     maxWidth: 800,
//     alignSelf: 'center',
//     overflow: 'hidden',
//   },
//   sheetHandle: {
//     width: 40,
//     height: 4,
//     borderRadius: 2,
//     backgroundColor: COLORS.border,
//     alignSelf: 'center',
//     marginBottom: 12,
//   },
//   modalHeader: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     marginBottom: 14,
//   },
//   modalHeaderTitle: {
//     fontSize: 20,
//     fontWeight: '800',
//     color: COLORS.textPrimary,
//   },
//   modalHeaderActions: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 12,
//   },
//   micButton: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 6,
//     backgroundColor: COLORS.accent,
//     paddingHorizontal: 12,
//     paddingVertical: 7,
//     borderRadius: 18,
//   },
//   micButtonActive: {
//     backgroundColor: COLORS.danger,
//   },
//   micButtonText: {
//     fontSize: 13,
//     fontWeight: '800',
//     color: COLORS.accentText,
//   },
//   micButtonTextActive: {
//     color: COLORS.textPrimary,
//   },
//   folderSelectorWrapper: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     marginBottom: 12,
//     gap: 8,
//   },
//   folderSelectorLabel: {
//     fontSize: 13,
//     fontWeight: '700',
//     color: COLORS.textSecondary,
//   },
//   folderScrollBounds: {
//     flex: 1,
//     minWidth: 0,
//   },
//   folderPillsRow: {
//     gap: 8,
//     alignItems: 'center',
//   },
//   noteFolderPill: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 4,
//     backgroundColor: COLORS.surfaceElevated,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     paddingHorizontal: 12,
//     paddingVertical: 6,
//     borderRadius: 16,
//   },
//   noteFolderPillActive: {
//     backgroundColor: COLORS.accent,
//     borderColor: COLORS.accent,
//   },
//   noteFolderPillText: {
//     fontSize: 12,
//     fontWeight: '700',
//     color: COLORS.textSecondary,
//   },
//   noteFolderPillTextActive: {
//     color: COLORS.accentText,
//   },
//   inputTitle: {
//     backgroundColor: COLORS.surfaceElevated,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     borderRadius: 12,
//     paddingHorizontal: 14,
//     paddingVertical: 12,
//     fontSize: 16,
//     fontWeight: '700',
//     color: COLORS.textPrimary,
//     marginBottom: 12,
//     ...Platform.select({
//       web: {
//         outlineStyle: 'none',
//       } as any,
//     }),
//   },
//   inputBody: {
//     flexShrink: 1,
//     backgroundColor: COLORS.surfaceElevated,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     borderRadius: 12,
//     paddingHorizontal: 14,
//     paddingVertical: 12,
//     fontSize: 15,
//     color: COLORS.textPrimary,
//     lineHeight: 22,
//     marginBottom: 16,
//     ...Platform.select({
//       web: {
//         outlineStyle: 'none',
//       } as any,
//     }),
//   },
//   modalFooter: {
//     flexDirection: 'row',
//     gap: 12,
//   },
//   cancelButton: {
//     flex: 1,
//     backgroundColor: COLORS.surfaceElevated,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     paddingVertical: 14,
//     borderRadius: 12,
//     alignItems: 'center',
//   },
//   cancelButtonText: {
//     color: COLORS.textPrimary,
//     fontWeight: '700',
//     fontSize: 15,
//   },
//   saveButton: {
//     flex: 1,
//     backgroundColor: COLORS.accent,
//     paddingVertical: 14,
//     borderRadius: 12,
//     alignItems: 'center',
//   },
//   saveButtonText: {
//     color: COLORS.accentText,
//     fontWeight: '800',
//     fontSize: 15,
//   },
// });



// newer0---
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Alert,
  useWindowDimensions,
  ScrollView,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import Head from 'expo-router/head';
import { useFocusEffect } from 'expo-router';

import { HorizontalScrollBar } from '@/components/text-helpers';
// =========================================

const STORAGE_KEY = '@notes_app_data';
const FOLDERS_STORAGE_KEY = '@notes_app_folders';

const PREFERRED_LANG = 'en-ZA';
const FALLBACK_LANG = 'en-US';

const COLORS = {
  bg: '#0F1115',
  surface: '#1A1D24',
  surfaceElevated: '#242832',
  border: '#2E3340',
  textPrimary: '#FFFFFF',
  textSecondary: '#9CA3AF',
  textMuted: '#6B7280',
  accent: '#F59E0B',
  accentText: '#111827',
  danger: '#EF4444',
};

interface Note {
  id: string;
  title: string;
  content: string;
  updatedAt: string;
  folderId?: string | null;
}

interface Folder {
  id: string;
  name: string;
  icon: keyof typeof Ionicons.glyphMap;
  isPredefined?: boolean;
}

const PREDEFINED_FOLDERS: Folder[] = [
  { id: 'favourites', name: 'Favourites', icon: 'star', isPredefined: true },
  { id: 'ideas', name: 'Ideas', icon: 'bulb', isPredefined: true },
];

const isExpoGo = Constants.appOwnership === 'expo';

function getNativeSpeechModule(): any | null {
  if (Platform.OS === 'web' || isExpoGo) {
    return null;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('expo-speech-recognition');
    const speechMod = mod?.ExpoSpeechRecognitionModule;
    if (!speechMod || typeof speechMod.start !== 'function') {
      return null;
    }
    return speechMod;
  } catch {
    return null;
  }
}

export default function NotesScreen() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [folders, setFolders] = useState<Folder[]>(PREDEFINED_FOLDERS);
  const [selectedFolderId, setSelectedFolderId] = useState<string>('all');

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const [currentNoteId, setCurrentNoteId] = useState<string | null>(null);
  const [title, setTitle] = useState<string>('');
  const [content, setContent] = useState<string>('');
  const [noteFolderId, setNoteFolderId] = useState<string | null>(null);

  // Speech-to-Text state & refs
  const [isListening, setIsListening] = useState<boolean>(false);
  const baseContentRef = useRef<string>('');
  const webRecognitionRef = useRef<any>(null);
  const nativeSubscriptionRef = useRef<any>(null);
  const activeLangRef = useRef<string>(PREFERRED_LANG);

  // Folder Create/Edit Modal State
  const [folderModalVisible, setFolderModalVisible] = useState<boolean>(false);
  const [editingFolder, setEditingFolder] = useState<Folder | null>(null);
  const [folderNameInput, setFolderNameInput] = useState<string>('');

  const { width, height } = useWindowDimensions();
  const horizontalPadding = width >= 768 ? 40 : 20;
  const noteModalMaxHeight = Math.min(height * 0.85, 680);
  const noteBodyHeight = Math.min(Math.max(height * 0.3, 170), 320);

  // useEffect(() => {
  //   loadData();
  //   return () => {
  //     cleanupNativeListeners();
  //   };
  // }, []);

  // newer---
  useFocusEffect(
  useCallback(() => {
    loadData();
    return () => {
      cleanupNativeListeners();
    };
  }, [])
);


  const cleanupNativeListeners = () => {
    if (Array.isArray(nativeSubscriptionRef.current)) {
      nativeSubscriptionRef.current.forEach((sub: any) => sub?.remove?.());
      nativeSubscriptionRef.current = null;
    }
  };

  const resolveNativeLocale = async (speechMod: any): Promise<string> => {
    try {
      if (typeof speechMod.getSupportedLocales === 'function') {
        const result = await speechMod.getSupportedLocales({});
        const supported = [
          ...(result?.locales ?? []),
          ...(result?.installedLocales ?? []),
        ].map((loc: string) => loc.toLowerCase().replace('_', '-'));

        if (supported.length > 0 && !supported.includes(PREFERRED_LANG.toLowerCase())) {
          return FALLBACK_LANG;
        }
      }
    } catch (error) {
      console.warn('Could not query supported locales, trying en-ZA first:', error);
    }
    return PREFERRED_LANG;
  };

  const startWebRecognition = (
    SpeechRecognitionCtor: any,
    lang: string,
    allowFallback: boolean
  ) => {
    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = lang;
      recognition.interimResults = true;
      recognition.continuous = true;
      activeLangRef.current = lang;

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);

      recognition.onerror = (event: any) => {
        console.warn(`Web speech error (${lang}):`, event?.error);

        if (
          allowFallback &&
          lang === PREFERRED_LANG &&
          event?.error === 'language-not-supported'
        ) {
          startWebRecognition(SpeechRecognitionCtor, FALLBACK_LANG, false);
          return;
        }

        setIsListening(false);
        window.alert(
          'Could not capture speech. Check microphone permissions and HTTPS.'
        );
      };

      recognition.onresult = (event: any) => {
        const transcript = Array.from(event.results || [])
          .map((res: any) => res?.[0]?.transcript || '')
          .join(' ')
          .trim();
        if (!transcript) return;

        const prefix = baseContentRef.current.trim();
        setContent(prefix ? `${prefix} ${transcript}` : transcript);
      };

      webRecognitionRef.current = recognition;
      recognition.start();
    } catch (error) {
      if (allowFallback && lang === PREFERRED_LANG) {
        startWebRecognition(SpeechRecognitionCtor, FALLBACK_LANG, false);
        return;
      }
      console.error('Failed to start web speech recognition:', error);
      setIsListening(false);
      window.alert('Unable to start speech-to-text in this browser.');
    }
  };

  const stopDictation = () => {
    try {
      if (Platform.OS === 'web') {
        webRecognitionRef.current?.stop();
      } else {
        const speechMod = getNativeSpeechModule();
        speechMod?.stop?.();
        cleanupNativeListeners();
      }
    } catch (error) {
      console.error('Failed to stop speech recognition:', error);
    } finally {
      setIsListening(false);
    }
  };

  const handleToggleDictation = async () => {
    if (isListening) {
      stopDictation();
      return;
    }

    if (Platform.OS === 'web') {
      const SpeechRecognitionCtor =
        (window as any).SpeechRecognition ||
        (window as any).webkitSpeechRecognition;

      if (!SpeechRecognitionCtor) {
        window.alert(
          'Speech recognition is not supported in this browser. Try Chrome, Edge, or Safari.'
        );
        return;
      }

      baseContentRef.current = content;
      startWebRecognition(SpeechRecognitionCtor, PREFERRED_LANG, true);
      return;
    }

    const speechMod = getNativeSpeechModule();
    if (!speechMod) {
      Alert.alert(
        'Development Build Required',
        'Voice dictation uses native speech recognition, which is unavailable in Expo Go. Use a development build to test dictation.'
      );
      return;
    }

    try {
      const permission = await speechMod.requestPermissionsAsync?.();
      if (permission && !permission.granted) {
        Alert.alert(
          'Permission Required',
          'Microphone and speech recognition permissions are required to dictate notes.'
        );
        return;
      }

      cleanupNativeListeners();

      const subs: any[] = [];
      if (typeof speechMod.addListener === 'function') {
        subs.push(
          speechMod.addListener('start', () => {
            setIsListening(true);
          })
        );
        subs.push(
          speechMod.addListener('end', () => {
            setIsListening(false);
            cleanupNativeListeners();
          })
        );
        subs.push(
          speechMod.addListener('result', (event: any) => {
            const results = Array.isArray(event?.results) ? event.results : [];
            const latestResult = results[results.length - 1];
            const transcript = latestResult?.transcript?.trim();
            if (!transcript) return;

            const prefix = baseContentRef.current.trim();
            const nextText =
              prefix && transcript.toLowerCase().startsWith(prefix.toLowerCase())
                ? transcript
                : prefix
                  ? `${prefix} ${transcript}`
                  : transcript;

            setContent(nextText);

            if (event?.isFinal) {
              baseContentRef.current = nextText;
            }
          })
        );
        subs.push(
          speechMod.addListener('error', (event: any) => {
            console.warn('Speech recognition error:', event?.error, event?.message);
            if (
              activeLangRef.current === PREFERRED_LANG &&
              (event?.error === 'language-not-supported' ||
                event?.message?.toLowerCase?.().includes('language'))
            ) {
              activeLangRef.current = FALLBACK_LANG;
              speechMod.start({
                lang: FALLBACK_LANG,
                interimResults: true,
                continuous: true,
              });
              return;
            }
            setIsListening(false);
            cleanupNativeListeners();
            Alert.alert(
              'Speech Recognition',
              event?.message || 'Could not capture speech. Check microphone permissions.'
            );
          })
        );
      }
      nativeSubscriptionRef.current = subs;

      const selectedLang = await resolveNativeLocale(speechMod);
      activeLangRef.current = selectedLang;
      baseContentRef.current = content;

      speechMod.start({
        lang: selectedLang,
        interimResults: true,
        continuous: true,
      });
    } catch (error) {
      console.error('Failed to start speech recognition:', error);
      setIsListening(false);
      cleanupNativeListeners();
      Alert.alert('Error', 'Unable to start speech-to-text on this device.');
    }
  };

  const loadData = async () => {
    try {
      const [storedNotes, storedFolders] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEY),
        AsyncStorage.getItem(FOLDERS_STORAGE_KEY),
      ]);

      if (storedNotes !== null) {
        setNotes(JSON.parse(storedNotes) as Note[]);
      }

      if (storedFolders !== null) {
        const customFolders = JSON.parse(storedFolders) as Folder[];
        setFolders([...PREDEFINED_FOLDERS, ...customFolders]);
      }
    } catch (error) {
      console.error('Failed to load notes or folders.', error);
    }
  };

  const saveNotesToStorage = async (updatedNotes: Note[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedNotes));
      setNotes(updatedNotes);
    } catch (error) {
      console.error('Failed to save notes.', error);
    }
  };

  const saveCustomFoldersToStorage = async (allFolders: Folder[]) => {
    try {
      const customOnly = allFolders.filter((f) => !f.isPredefined);
      await AsyncStorage.setItem(FOLDERS_STORAGE_KEY, JSON.stringify(customOnly));
      setFolders(allFolders);
    } catch (error) {
      console.error('Failed to save folders.', error);
    }
  };

  const openCreateFolderModal = () => {
    setEditingFolder(null);
    setFolderNameInput('');
    setFolderModalVisible(true);
  };

  const openEditFolderModal = (folder: Folder) => {
    if (folder.isPredefined) return;
    setEditingFolder(folder);
    setFolderNameInput(folder.name);
    setFolderModalVisible(true);
  };

  const closeFolderModal = () => {
    setFolderModalVisible(false);
    setEditingFolder(null);
    setFolderNameInput('');
  };

  const handleSaveFolder = async () => {
    const trimmed = folderNameInput.trim();
    if (!trimmed) {
      if (Platform.OS === 'web') {
        window.alert('Folder name cannot be empty.');
      } else {
        Alert.alert('Validation', 'Folder name cannot be empty.');
      }
      return;
    }

    const duplicate = folders.some(
      (f) => f.name.toLowerCase() === trimmed.toLowerCase() && f.id !== editingFolder?.id
    );
    if (duplicate) {
      if (Platform.OS === 'web') {
        window.alert('A folder with this name already exists.');
      } else {
        Alert.alert('Duplicate', 'A folder with this name already exists.');
      }
      return;
    }

    if (editingFolder) {
      const updatedFolders = folders.map((f) =>
        f.id === editingFolder.id ? { ...f, name: trimmed } : f
      );
      await saveCustomFoldersToStorage(updatedFolders);
    } else {
      const newFolder: Folder = {
        id: `folder_${Date.now()}`,
        name: trimmed,
        icon: 'folder',
        isPredefined: false,
      };
      await saveCustomFoldersToStorage([...folders, newFolder]);
      setSelectedFolderId(newFolder.id);
    }

    closeFolderModal();
  };

  const handleDeleteFolder = (folder: Folder) => {
    if (folder.isPredefined) return;

    const performDelete = async () => {
      const updatedFolders = folders.filter((f) => f.id !== folder.id);
      await saveCustomFoldersToStorage(updatedFolders);

      const updatedNotes = notes.map((n) =>
        n.folderId === folder.id ? { ...n, folderId: null } : n
      );
      await saveNotesToStorage(updatedNotes);

      if (selectedFolderId === folder.id) {
        setSelectedFolderId('all');
      }
    };

    if (Platform.OS === 'web') {
      const confirmed = window.confirm(
        `Delete folder "${folder.name}"? Notes inside will remain in All Notes.`
      );
      if (confirmed) performDelete();
    } else {
      Alert.alert(
        'Delete Folder',
        `Delete "${folder.name}"? Notes inside will remain in All Notes.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: performDelete },
        ]
      );
    }
  };

  const handleSaveNote = () => {
    if (isListening) {
      stopDictation();
    }

    if (!title.trim() && !content.trim()) {
      if (Platform.OS === 'web') {
        window.alert('Note cannot be empty.');
      } else {
        Alert.alert('Validation', 'Note cannot be empty.');
      }
      return;
    }

    const timestamp = new Date().toLocaleString();

    if (currentNoteId) {
      const updatedNotes: Note[] = notes.map((note) =>
        note.id === currentNoteId
          ? {
              ...note,
              title: title.trim() || 'Untitled Note',
              content: content.trim(),
              updatedAt: timestamp,
              folderId: noteFolderId,
            }
          : note
      );
      saveNotesToStorage(updatedNotes);
    } else {
      const newNote: Note = {
        id: Date.now().toString(),
        title: title.trim() || 'Untitled Note',
        content: content.trim(),
        updatedAt: timestamp,
        folderId: noteFolderId,
      };
      saveNotesToStorage([newNote, ...notes]);
    }

    closeModal();
  };

  const handleDeleteNote = (id: string) => {
    if (Platform.OS === 'web') {
      const confirmed = window.confirm('Are you sure you want to delete this note?');
      if (confirmed) {
        const updatedNotes: Note[] = notes.filter((note) => note.id !== id);
        saveNotesToStorage(updatedNotes);
      }
    } else {
      Alert.alert('Delete Note', 'Are you sure you want to delete this note?', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            const updatedNotes: Note[] = notes.filter((note) => note.id !== id);
            saveNotesToStorage(updatedNotes);
          },
        },
      ]);
    }
  };

  const openModalForEdit = (note: Note) => {
    setCurrentNoteId(note.id);
    setTitle(note.title);
    setContent(note.content);
    setNoteFolderId(note.folderId ?? null);
    setModalVisible(true);
  };

  const openModalForCreate = () => {
    setCurrentNoteId(null);
    setTitle('');
    setContent('');
    setNoteFolderId(selectedFolderId === 'all' ? null : selectedFolderId);
    setModalVisible(true);
  };

  const closeModal = () => {
    if (isListening) {
      stopDictation();
    }
    setModalVisible(false);
    setCurrentNoteId(null);
    setTitle('');
    setContent('');
    setNoteFolderId(null);
  };

  const filteredNotes = notes.filter((note) => {
    const matchesFolder =
      selectedFolderId === 'all' || note.folderId === selectedFolderId;
    const matchesSearch =
      note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      note.content.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFolder && matchesSearch;
  });

  const getFolderById = (id?: string | null) =>
    folders.find((f) => f.id === id);

  const activeFolderObj = folders.find((f) => f.id === selectedFolderId);

  return (
    <>
      <Head>
        <title>My Notes</title>
      </Head>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={[styles.outerContainer, { paddingHorizontal: horizontalPadding }]}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.contentWrapper}>
            <View style={styles.headerContainer}>
              <View style={{ flex: 1 }}>
                <Text style={styles.headerTitle}>My Notes</Text>
                <Text style={styles.headerSubtitle}>
                  Organize your notes and ideas
                </Text>
              </View>

              <View style={styles.countBadge}>
                <Text style={styles.noteCount}>
                  {filteredNotes.length}{' '}
                  {filteredNotes.length === 1 ? 'note' : 'notes'}
                </Text>
              </View>
            </View>

            <View style={styles.foldersSection}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.foldersScrollContent}
              >
                <TouchableOpacity
                  style={[
                    styles.folderChip,
                    selectedFolderId === 'all' && styles.folderChipActive,
                  ]}
                  onPress={() => setSelectedFolderId('all')}
                >
                  <Ionicons
                    name="layers-outline"
                    size={16}
                    color={
                      selectedFolderId === 'all'
                        ? COLORS.accentText
                        : COLORS.textSecondary
                    }
                  />
                  <Text
                    style={[
                      styles.folderChipText,
                      selectedFolderId === 'all' && styles.folderChipTextActive,
                    ]}
                  >
                    All ({notes.length})
                  </Text>
                </TouchableOpacity>

                {folders.map((folder) => {
                  const isSelected = selectedFolderId === folder.id;
                  const count = notes.filter((n) => n.folderId === folder.id).length;
                  const isFavourites = folder.id === 'favourites';

                  return (
                    <TouchableOpacity
                      key={folder.id}
                      style={[
                        styles.folderChip,
                        isSelected && styles.folderChipActive,
                      ]}
                      onPress={() => setSelectedFolderId(folder.id)}
                    >
                      {isFavourites ? (
                        <Ionicons
                          name="star"
                          size={16}
                          color={isSelected ? COLORS.accentText : COLORS.accent}
                        />
                      ) : (
                        <Text
                          style={[
                            styles.folderChipText,
                            isSelected && styles.folderChipTextActive,
                          ]}
                        >
                          {folder.name} ({count})
                        </Text>
                      )}

                      {!folder.isPredefined && (
                        <View style={styles.folderChipActions}>
                          <TouchableOpacity
                            onPress={() => openEditFolderModal(folder)}
                            hitSlop={6}
                            style={styles.folderMiniAction}
                          >
                            <Ionicons
                              name="pencil"
                              size={13}
                              color={
                                isSelected ? COLORS.accentText : COLORS.textSecondary
                              }
                            />
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() => handleDeleteFolder(folder)}
                            hitSlop={6}
                            style={styles.folderMiniAction}
                          >
                            <Ionicons
                              name="trash"
                              size={13}
                              color={isSelected ? COLORS.accentText : COLORS.danger}
                            />
                          </TouchableOpacity>
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}

                <TouchableOpacity
                  style={styles.addFolderChip}
                  onPress={openCreateFolderModal}
                >
                  <Ionicons name="add" size={16} color={COLORS.accent} />
                  <Text style={styles.addFolderChipText}>New Folder</Text>
                </TouchableOpacity>
              </ScrollView>
            </View>

            <View style={styles.searchContainer}>
              <Ionicons
                name="search"
                size={20}
                color={COLORS.accent}
                style={styles.searchIcon}
              />
              <TextInput
                style={styles.searchInput}
                placeholder={
                  activeFolderObj
                    ? `Search in ${activeFolderObj.name}...`
                    : 'Search all notes...'
                }
                placeholderTextColor={COLORS.textMuted}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Ionicons name="close-circle" size={18} color={COLORS.textSecondary} />
                </TouchableOpacity>
              )}
            </View>

            {/* Notes List */}

            {filteredNotes.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons
                  name="pencil"
                  size={64}
                  color={COLORS.border}
                />
                <Text style={styles.emptyText}>
                  {activeFolderObj
                    ? `No notes in "${activeFolderObj.name}"`
                    : 'No notes found'}
                </Text>
                <Text style={styles.emptySubtext}>
                  Tap the + button below to add a note.
                </Text>
              </View>
            ) : (
              <View style={styles.listContainer}>
                {filteredNotes.map((item) => {
                  const assignedFolder = getFolderById(item.folderId);

                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={styles.noteCard}
                      activeOpacity={0.75}
                      onPress={() => openModalForEdit(item)}
                    >
                      <View style={styles.noteContentContainer}>
                        <Text style={styles.noteTitle} numberOfLines={1}>
                          {item.title}
                        </Text>

                        <Text style={styles.noteSnippet} numberOfLines={2}>
                          {item.content}
                        </Text>
                        <Text style={styles.noteDate}>{item.updatedAt}</Text>
                      </View>

                      <View style={styles.noteRightActions}>
                        {assignedFolder ? (
                          <View style={styles.noteFolderBadge}>
                            <Ionicons
                              name={assignedFolder.icon}
                              size={11}
                              color={COLORS.accent}
                            />
                            <Text style={styles.noteFolderBadgeText}>
                              {assignedFolder.name}
                            </Text>
                          </View>
                        ) : (
                          <View style={styles.badgePlaceholder} />
                        )}

                        <TouchableOpacity
                          style={styles.deleteButton}
                          onPress={() => handleDeleteNote(item.id)}
                          hitSlop={6}
                        >
                          <Ionicons name="trash-outline" size={20} color={COLORS.danger} />
                        </TouchableOpacity>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>
        </ScrollView>

        <TouchableOpacity
          style={styles.fab}
          activeOpacity={0.85}
          onPress={openModalForCreate}
        >
          <Ionicons name="add" size={28} color={COLORS.accentText} />
        </TouchableOpacity>

        {/* Add/Edit Note Bottom Sheet Overlay */}
        <Modal
          animationType="slide"
          transparent={true}
          visible={modalVisible}
          onRequestClose={closeModal}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalOverlay}
          >
            <Pressable style={styles.modalBackdrop} onPress={closeModal} />

            <View style={[styles.modalContent, { maxHeight: noteModalMaxHeight }]}>
              <View style={styles.sheetHandle} />

              <View style={styles.modalHeader}>
                <Text style={styles.modalHeaderTitle}>
                  {currentNoteId ? 'Edit Note' : 'New Note'}
                </Text>

                <View style={styles.modalHeaderActions}>
                  <TouchableOpacity
                    style={[
                      styles.micButton,
                      isListening && styles.micButtonActive,
                    ]}
                    onPress={handleToggleDictation}
                  >
                    <Ionicons
                      name={isListening ? 'stop' : 'mic'}
                      size={16}
                      color={isListening ? COLORS.textPrimary : COLORS.accentText}
                    />
                    <Text
                      style={[
                        styles.micButtonText,
                        isListening && styles.micButtonTextActive,
                      ]}
                    >
                      {isListening ? 'Stop' : 'Dictate'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity onPress={closeModal}>
                    <Ionicons name="close" size={24} color={COLORS.textSecondary} />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.folderSelectorWrapper}>
                <Text style={styles.folderSelectorLabel}>Folder:</Text>

                <View style={styles.folderScrollBounds}>
                  <HorizontalScrollBar contentContainerStyle={styles.folderPillsRow}>
                    <TouchableOpacity
                      style={[
                        styles.noteFolderPill,
                        noteFolderId === null && styles.noteFolderPillActive,
                      ]}
                      onPress={() => setNoteFolderId(null)}
                    >
                      <Text
                        style={[
                          styles.noteFolderPillText,
                          noteFolderId === null && styles.noteFolderPillTextActive,
                        ]}
                      >
                        None
                      </Text>
                    </TouchableOpacity>

                    {folders.map((folder) => {
                      const active = noteFolderId === folder.id;
                      const isFavourites = folder.id === 'favourites';

                      return (
                        <TouchableOpacity
                          key={folder.id}
                          style={[
                            styles.noteFolderPill,
                            active && styles.noteFolderPillActive,
                          ]}
                          onPress={() => setNoteFolderId(folder.id)}
                        >
                          {isFavourites ? (
                            <Ionicons
                              name="star"
                              size={13}
                              color={active ? COLORS.accentText : COLORS.accent}
                            />
                          ) : (
                            <Text
                              style={[
                                styles.noteFolderPillText,
                                active && styles.noteFolderPillTextActive,
                              ]}
                            >
                              {folder.name}
                            </Text>
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </HorizontalScrollBar>
                </View>
              </View>

              <TextInput
                style={styles.inputTitle}
                placeholder="Title"
                placeholderTextColor={COLORS.textMuted}
                value={title}
                onChangeText={setTitle}
              />

              <TextInput
                style={[styles.inputBody, { height: noteBodyHeight }]}
                placeholder="Start typing or tap Dictate to speak your note..."
                placeholderTextColor={COLORS.textMuted}
                multiline
                scrollEnabled
                textAlignVertical="top"
                value={content}
                onChangeText={setContent}
              />

              <View style={styles.modalFooter}>
                <TouchableOpacity style={styles.cancelButton} onPress={closeModal}>
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.saveButton} onPress={handleSaveNote}>
                  <Text style={styles.saveButtonText}>Save Note</Text>
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {/* Create / Edit Folder Bottom Sheet Overlay */}
        <Modal
          animationType="slide"
          transparent={true}
          visible={folderModalVisible}
          onRequestClose={closeFolderModal}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalOverlay}
          >
            <Pressable style={styles.modalBackdrop} onPress={closeFolderModal} />

            <View style={styles.modalContent}>
              <View style={styles.sheetHandle} />

              <View style={styles.modalHeader}>
                <Text style={styles.modalHeaderTitle}>
                  {editingFolder ? 'Rename Folder' : 'Create Folder'}
                </Text>
                <TouchableOpacity onPress={closeFolderModal}>
                  <Ionicons name="close" size={24} color={COLORS.textSecondary} />
                </TouchableOpacity>
              </View>

              <TextInput
                style={styles.inputTitle}
                placeholder="Folder name (e.g. Bills, Savings Goals)"
                placeholderTextColor={COLORS.textMuted}
                value={folderNameInput}
                onChangeText={setFolderNameInput}
                autoFocus
              />

              <View style={styles.modalFooter}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={closeFolderModal}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.saveButton}
                  onPress={handleSaveFolder}
                >
                  <Text style={styles.saveButtonText}>
                    {editingFolder ? 'Update Folder' : 'Create Folder'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scrollContent: {
    paddingTop: 24,
    paddingBottom: 120,
  },
  contentWrapper: {
    width: '100%',
    maxWidth: 800,
    alignSelf: 'center',
  },
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  headerTitle: {
    marginTop: 20,
    fontWeight: '400',
    fontFamily: 'serif',
    fontSize: 50,
    color: COLORS.textPrimary,
  },
  headerSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  countBadge: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  noteCount: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.accent,
  },
  foldersSection: {
     marginTop: 12,
    marginBottom: 20,
  },
  foldersScrollContent: {
    gap: 8,
    paddingRight: 16,
  },
  folderChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  folderChipActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  folderChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  folderChipTextActive: {
    color: COLORS.accentText,
  },
  folderChipActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginLeft: 4,
  },
  folderMiniAction: {
    padding: 2,
  },
  addFolderChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  addFolderChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.accent,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
      
    marginTop: 10, 
    marginBottom: 30,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: COLORS.textPrimary,
    ...Platform.select({
      web: {
        outlineStyle: 'none',
      } as any,
    }),
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    gap: 8,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  listContainer: {
    gap: 12,
  },
  noteCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    
    marginBottom: 5, 
    padding: 16,
  },
  noteContentContainer: {
    flex: 1,
    marginRight: 12,
  },
  noteTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  noteSnippet: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginBottom: 8,
  },
  noteDate: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  noteRightActions: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  noteFolderBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  noteFolderBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.accent,
  },
  badgePlaceholder: {
    height: 22,
  },
  deleteButton: {
    padding: 4,
  },
  fab: {
    position: 'absolute',
    right: 24,
    bottom: 28,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFill,
  },
  modalContent: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 32 : 20,
    width: '100%',
    maxWidth: 800,
    alignSelf: 'center',
    overflow: 'hidden',
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginBottom: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalHeaderTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  modalHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  micButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.accent,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
  },
  micButtonActive: {
    backgroundColor: COLORS.danger,
  },
  micButtonText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.accentText,
  },
  micButtonTextActive: {
    color: COLORS.textPrimary,
  },
  folderSelectorWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  folderSelectorLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  folderScrollBounds: {
    flex: 1,
    minWidth: 0,
  },
  folderPillsRow: {
    gap: 8,
    alignItems: 'center',
  },
  noteFolderPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  noteFolderPillActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  noteFolderPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  noteFolderPillTextActive: {
    color: COLORS.accentText,
  },
  inputTitle: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 12,
    ...Platform.select({
      web: {
        outlineStyle: 'none',
      } as any,
    }),
  },
  inputBody: {
    flexShrink: 1,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORS.textPrimary,
    lineHeight: 22,
    marginBottom: 16,
    ...Platform.select({
      web: {
        outlineStyle: 'none',
      } as any,
    }),
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: COLORS.textPrimary,
    fontWeight: '700',
    fontSize: 15,
  },
  saveButton: {
    flex: 1,
    backgroundColor: COLORS.accent,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveButtonText: {
    color: COLORS.accentText,
    fontWeight: '800',
    fontSize: 15,
  },
});
