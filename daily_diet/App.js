
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  SectionList,
  ScrollView,
  StyleSheet,
  Alert,
  Modal,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationContainer, useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// ─── THEME ───────────────────────────────────────────────────
const C = {
  redDark:    '#BF3B44',
  redMid:     '#F3BABD',
  redLight:   '#F4E6E7',
  greenDark:  '#639339',
  greenMid:   '#CBE4B4',
  greenLight: '#E5F0DB',
  gray1: '#1B1D1E',
  gray2: '#333638',
  gray3: '#5C6265',
  gray4: '#B9BBBC',
  gray6: '#EFF0F0',
  gray7: '#FAFAFA',
  white: '#FFFFFF',
};

// ─── STORAGE ─────────────────────────────────────────────────
const MEALS_KEY = '@dailydiet:meals';

async function getMeals() {
  try {
    const data = await AsyncStorage.getItem(MEALS_KEY);
    return data ? JSON.parse(data) : [];
  } catch { return []; }
}

async function saveMeal(meal) {
  const meals = await getMeals();
  await AsyncStorage.setItem(MEALS_KEY, JSON.stringify([...meals, meal]));
}

async function updateMeal(updated) {
  const meals = await getMeals();
  await AsyncStorage.setItem(MEALS_KEY, JSON.stringify(meals.map(m => m.id === updated.id ? updated : m)));
}

async function deleteMeal(id) {
  const meals = await getMeals();
  await AsyncStorage.setItem(MEALS_KEY, JSON.stringify(meals.filter(m => m.id !== id)));
}

function groupByDate(meals) {
  const groups = {};
  meals.forEach(m => {
    if (!groups[m.date]) groups[m.date] = [];
    groups[m.date].push(m);
  });
  return Object.keys(groups)
    .sort((a, b) => {
      const p = s => { const [d,mo,y] = s.split('.'); return new Date(y, mo-1, d); };
      return p(b) - p(a);
    })
    .map(date => ({ title: date, data: groups[date].sort((a,b) => b.time.localeCompare(a.time)) }));
}

function calcStats(meals) {
  const total = meals.length;
  if (!total) return { total:0, inDiet:0, outDiet:0, percent:0 };
  const inDiet = meals.filter(m => m.inDiet).length;
  return { total, inDiet, outDiet: total - inDiet, percent: parseFloat(((inDiet/total)*100).toFixed(2)) };
}

function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

// ─── HOME ─────────────────────────────────────────────────────
function Home() {
  const navigation = useNavigation();
  const [sections, setSections] = useState([]);
  const [stats, setStats] = useState({ percent:0, total:0 });

  useFocusEffect(useCallback(() => {
    (async () => {
      const meals = await getMeals();
      setSections(groupByDate(meals));
      setStats(calcStats(meals));
    })();
  }, []));

  const good = stats.percent >= 50;
  const hBg = good ? C.greenLight : C.redLight;
  const hColor = good ? C.greenDark : C.redDark;

  return (
    <View style={s.flex}>
      <StatusBar backgroundColor={hBg} barStyle="dark-content" />

      {/* Stats card */}
      <View style={[s.statsCard, { backgroundColor: hBg }]}>
        <TouchableOpacity style={s.arrowBtn} onPress={() => navigation.navigate('Stats')}>
          <Text style={[s.arrowIcon, { color: hColor }]}>↗</Text>
        </TouchableOpacity>
        <Text style={[s.percentTxt, { color: hColor }]}>
          {stats.percent.toFixed(2).replace('.', ',')}%
        </Text>
        <Text style={s.percentSub}>das refeições dentro da dieta</Text>
      </View>

      {/* Top bar */}
      <View style={s.topBar}>
        <View style={s.logo}>
          <View style={s.logoCircle}><Text style={s.logoCircleTxt}>⊕</Text></View>
          <Text style={s.logoTxt}><Text style={{ fontWeight:'bold' }}>daily</Text>{'\n'}diet</Text>
        </View>
        <View style={s.avatar}><Text style={s.avatarTxt}>U</Text></View>
      </View>

      <Text style={s.listLabel}>Refeições</Text>

      <TouchableOpacity style={s.newBtn} onPress={() => navigation.navigate('MealForm', {})} activeOpacity={0.8}>
        <Text style={s.newBtnTxt}>+ Nova refeição</Text>
      </TouchableOpacity>

      <SectionList
        sections={sections}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity style={s.mealRow} onPress={() => navigation.navigate('MealDetail', { meal: item })} activeOpacity={0.7}>
            <Text style={s.mealTime}>{item.time}</Text>
            <View style={s.mealDivider} />
            <Text style={s.mealName} numberOfLines={1}>{item.name}</Text>
            <View style={[s.dot, { backgroundColor: item.inDiet ? C.greenDark : C.redDark }]} />
          </TouchableOpacity>
        )}
        renderSectionHeader={({ section }) => (
          <Text style={s.sectionHeader}>{section.title}</Text>
        )}
        contentContainerStyle={{ paddingBottom: 32 }}
        ListEmptyComponent={<Text style={s.empty}>Nenhuma refeição cadastrada ainda.</Text>}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

// ─── STATS ────────────────────────────────────────────────────
function Stats() {
  const navigation = useNavigation();
  const [stats, setStats] = useState({ percent:0, total:0, inDiet:0, outDiet:0 });

  useFocusEffect(useCallback(() => {
    (async () => { setStats(calcStats(await getMeals())); })();
  }, []));

  const good = stats.percent >= 50;
  const bg = good ? C.greenLight : C.redLight;
  const accent = good ? C.greenDark : C.redDark;

  return (
    <View style={s.flex}>
      <View style={[s.statsTop, { backgroundColor: bg }]}>
        <TouchableOpacity style={s.backBtnAbs} onPress={() => navigation.goBack()}>
          <Text style={[s.backArrow, { color: accent }]}>←</Text>
        </TouchableOpacity>
        <Text style={[s.percentTxt, { color: accent }]}>{stats.percent.toFixed(2).replace('.', ',')}%</Text>
        <Text style={s.percentSub}>das refeições dentro da dieta</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 32 }}>
        <Text style={s.statsTitle}>Estatísticas gerais</Text>

        <View style={[s.cardFull, { backgroundColor: C.gray6 }]}>
          <Text style={s.cardNum}>{stats.total}</Text>
          <Text style={s.cardLbl}>refeições registradas</Text>
        </View>

        <View style={s.row}>
          <View style={[s.cardHalf, { backgroundColor: C.greenLight }]}>
            <Text style={[s.cardNum, { color: C.greenDark }]}>{stats.inDiet}</Text>
            <Text style={s.cardLbl}>refeições{'\n'}dentro da dieta</Text>
          </View>
          <View style={[s.cardHalf, { backgroundColor: C.redLight }]}>
            <Text style={[s.cardNum, { color: C.redDark }]}>{stats.outDiet}</Text>
            <Text style={s.cardLbl}>refeições{'\n'}fora da dieta</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

// ─── MEAL FORM ────────────────────────────────────────────────
function MealForm() {
  const navigation = useNavigation();
  const route = useRoute();
  const editMeal = route.params?.meal ?? null;
  const isEditing = !!editMeal;

  const [name, setName]         = useState(editMeal?.name ?? '');
  const [desc, setDesc]         = useState(editMeal?.description ?? '');
  const [date, setDate]         = useState(editMeal?.date ?? '');
  const [time, setTime]         = useState(editMeal?.time ?? '');
  const [inDiet, setInDiet]     = useState(editMeal?.inDiet ?? null);

  const fmtDate = t => { const c = t.replace(/\D/g,''); if(c.length<=2) return c; if(c.length<=4) return `${c.slice(0,2)}.${c.slice(2)}`; return `${c.slice(0,2)}.${c.slice(2,4)}.${c.slice(4,8)}`; };
  const fmtTime = t => { const c = t.replace(/\D/g,''); if(c.length<=2) return c; return `${c.slice(0,2)}:${c.slice(2,4)}`; };

  async function handleSave() {
    if (!name.trim())              return Alert.alert('Atenção', 'O nome é obrigatório.');
    if (date.length < 8)           return Alert.alert('Atenção', 'Informe uma data válida (DD.MM.AAAA).');
    if (time.length < 5)           return Alert.alert('Atenção', 'Informe um horário válido (HH:MM).');
    if (inDiet === null)           return Alert.alert('Atenção', 'Informe se está dentro da dieta.');

    const meal = { id: editMeal?.id ?? genId(), name: name.trim(), description: desc.trim(), date, time, inDiet };

    if (isEditing) {
      await updateMeal(meal);
      navigation.navigate('MealDetail', { meal });
    } else {
      await saveMeal(meal);
      navigation.navigate('MealFeedback', { inDiet });
    }
  }

  return (
    <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={s.flex}>
        <View style={s.formHeader}>
          <TouchableOpacity style={s.backBtnAbs} onPress={() => navigation.goBack()}>
            <Text style={s.backArrow}>←</Text>
          </TouchableOpacity>
          <Text style={s.formHeaderTxt}>{isEditing ? 'Editar refeição' : 'Nova refeição'}</Text>
        </View>

        <ScrollView contentContainerStyle={s.formBody} showsVerticalScrollIndicator={false}>
          <Text style={s.label}>Nome</Text>
          <TextInput style={s.input} value={name} onChangeText={setName} placeholder="Ex: Almoço" placeholderTextColor={C.gray4} />

          <Text style={s.label}>Descrição</Text>
          <TextInput style={[s.input, s.inputMulti]} value={desc} onChangeText={setDesc} placeholder="Descrição da refeição" placeholderTextColor={C.gray4} multiline numberOfLines={4} textAlignVertical="top" />

          <View style={s.row}>
            <View style={{ flex:1 }}>
              <Text style={s.label}>Data</Text>
              <TextInput style={s.input} value={date} onChangeText={t => setDate(fmtDate(t))} placeholder="DD.MM.AAAA" placeholderTextColor={C.gray4} keyboardType="numeric" maxLength={10} />
            </View>
            <View style={{ flex:1 }}>
              <Text style={s.label}>Hora</Text>
              <TextInput style={s.input} value={time} onChangeText={t => setTime(fmtTime(t))} placeholder="HH:MM" placeholderTextColor={C.gray4} keyboardType="numeric" maxLength={5} />
            </View>
          </View>

          <Text style={s.label}>Está dentro da dieta?</Text>
          <View style={s.row}>
            <TouchableOpacity
              style={[s.selectBtn, inDiet === true && { backgroundColor: C.greenLight, borderColor: C.greenDark }]}
              onPress={() => setInDiet(true)}
            >
              <View style={[s.selectDot, { backgroundColor: C.greenDark }]} />
              <Text style={[s.selectTxt, inDiet === true && { fontWeight:'bold' }]}>Sim</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.selectBtn, inDiet === false && { backgroundColor: C.redLight, borderColor: C.redDark }]}
              onPress={() => setInDiet(false)}
            >
              <View style={[s.selectDot, { backgroundColor: C.redDark }]} />
              <Text style={[s.selectTxt, inDiet === false && { fontWeight:'bold' }]}>Não</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={s.saveBtn} onPress={handleSave} activeOpacity={0.8}>
            <Text style={s.saveBtnTxt}>{isEditing ? 'Salvar alterações' : 'Cadastrar refeição'}</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

// ─── MEAL DETAIL ──────────────────────────────────────────────
function MealDetail() {
  const navigation = useNavigation();
  const route = useRoute();
  const [meal, setMeal] = useState(route.params?.meal);
  const [showModal, setShowModal] = useState(false);

  useFocusEffect(useCallback(() => {
    if (route.params?.meal) setMeal(route.params.meal);
  }, [route.params?.meal]));

  async function handleDelete() {
    await deleteMeal(meal.id);
    navigation.navigate('Home');
  }

  if (!meal) return null;

  return (
    <View style={s.flex}>
      <View style={s.formHeader}>
        <TouchableOpacity style={s.backBtnAbs} onPress={() => navigation.navigate('Home')}>
          <Text style={s.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={s.formHeaderTxt}>Refeição</Text>
      </View>

      <View style={{ flex:1, padding:24 }}>
        <Text style={s.detailName}>{meal.name}</Text>
        <Text style={s.label}>Descrição</Text>
        <Text style={s.detailDesc}>{meal.description || 'Sem descrição'}</Text>
        <Text style={s.label}>Data e hora</Text>
        <Text style={s.detailInfo}>{meal.date} às {meal.time}</Text>

        <View style={[s.dietTag, { backgroundColor: meal.inDiet ? C.greenLight : C.redLight }]}>
          <View style={[s.tagDot, { backgroundColor: meal.inDiet ? C.greenDark : C.redDark }]} />
          <Text style={s.tagTxt}>{meal.inDiet ? 'dentro da dieta' : 'fora da dieta'}</Text>
        </View>
      </View>

      <View style={s.detailActions}>
        <TouchableOpacity style={s.editBtn} onPress={() => navigation.navigate('MealForm', { meal })} activeOpacity={0.8}>
          <Text style={s.editBtnTxt}>Editar refeição</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.deleteBtn} onPress={() => setShowModal(true)} activeOpacity={0.8}>
          <Text style={s.deleteBtnTxt}>Excluir refeição</Text>
        </TouchableOpacity>
      </View>

      <Modal transparent visible={showModal} animationType="fade" onRequestClose={() => setShowModal(false)}>
        <View style={s.overlay}>
          <View style={s.modalBox}>
            <Text style={s.modalTitle}>Deseja realmente excluir o registro da refeição?</Text>
            <View style={s.row}>
              <TouchableOpacity style={s.modalCancelBtn} onPress={() => setShowModal(false)}>
                <Text style={s.modalCancelTxt}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.modalConfirmBtn} onPress={handleDelete}>
                <Text style={s.modalConfirmTxt}>Sim, excluir</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ─── MEAL FEEDBACK ────────────────────────────────────────────
function MealFeedback() {
  const navigation = useNavigation();
  const { inDiet } = useRoute().params;
  const good = inDiet;

  return (
    <View style={s.feedbackContainer}>
      <Text style={[s.feedbackTitle, { color: good ? C.greenDark : C.redDark }]}>
        {good ? 'Continue assim!' : 'Que pena!'}
      </Text>
      <Text style={s.feedbackMsg}>
        {good
          ? 'Você continua dentro da sua dieta. Muito bem!'
          : 'Você saiu da dieta desta vez, mas continue se esforçando e não desista!'}
      </Text>
      <View style={[s.feedbackIllus, { borderColor: good ? C.greenMid : C.redMid }]}>
        <Text style={{ fontSize: 80 }}>{good ? '🥗' : '🍔'}</Text>
      </View>
      <TouchableOpacity style={s.saveBtn} onPress={() => navigation.navigate('Home')} activeOpacity={0.8}>
        <Text style={s.saveBtnTxt}>Ir para a página inicial</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── NAVIGATION ───────────────────────────────────────────────
const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Home"         component={Home} />
        <Stack.Screen name="Stats"        component={Stats} />
        <Stack.Screen name="MealForm"     component={MealForm} />
        <Stack.Screen name="MealDetail"   component={MealDetail} />
        <Stack.Screen name="MealFeedback" component={MealFeedback} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

// ─── STYLES ───────────────────────────────────────────────────
const s = StyleSheet.create({
  flex: { flex:1, backgroundColor: C.white },

  // Home
  statsCard: { marginHorizontal:24, marginTop:50, borderRadius:8, padding:20, alignItems:'center', position:'relative', marginBottom:8 },
  arrowBtn:  { position:'absolute', top:10, right:14 },
  arrowIcon: { fontSize:18, fontWeight:'bold' },
  percentTxt:{ fontSize:32, fontWeight:'bold', marginBottom:2 },
  percentSub:{ fontSize:14, color:C.gray2 },
  topBar:    { flexDirection:'row', justifyContent:'space-between', alignItems:'center', paddingHorizontal:24, marginTop:16, marginBottom:4 },
  logo:      { flexDirection:'row', alignItems:'center', gap:6 },
  logoCircle:{ width:36, height:36, borderRadius:18, backgroundColor:C.greenDark, alignItems:'center', justifyContent:'center' },
  logoCircleTxt: { color:C.white, fontSize:18 },
  logoTxt:   { fontSize:16, color:C.gray1, lineHeight:18 },
  avatar:    { width:40, height:40, borderRadius:20, backgroundColor:C.greenMid, borderWidth:2, borderColor:C.greenDark, alignItems:'center', justifyContent:'center' },
  avatarTxt: { fontWeight:'bold', color:C.greenDark },
  listLabel: { fontSize:16, color:C.gray1, paddingHorizontal:24, marginTop:16, marginBottom:8 },
  newBtn:    { marginHorizontal:24, backgroundColor:C.gray1, borderRadius:6, paddingVertical:16, alignItems:'center', marginBottom:16 },
  newBtnTxt: { color:C.white, fontWeight:'bold', fontSize:14 },
  sectionHeader: { fontSize:18, fontWeight:'bold', color:C.gray1, paddingHorizontal:24, paddingTop:12, paddingBottom:8, backgroundColor:C.white },
  mealRow:   { marginHorizontal:24, marginBottom:8, borderRadius:6, borderWidth:1, borderColor:C.gray6, padding:14, flexDirection:'row', alignItems:'center' },
  mealTime:  { fontSize:12, fontWeight:'bold', color:C.gray3, marginRight:12 },
  mealDivider:{ width:1, height:18, backgroundColor:C.gray4, marginRight:12 },
  mealName:  { flex:1, fontSize:16, color:C.gray2 },
  dot:       { width:14, height:14, borderRadius:7, marginLeft:8 },
  empty:     { textAlign:'center', color:C.gray4, marginTop:48, fontSize:14 },

  // Stats
  statsTop:  { paddingTop:60, paddingBottom:32, alignItems:'center', position:'relative' },
  statsTitle:{ fontSize:14, fontWeight:'bold', color:C.gray3, textAlign:'center', marginBottom:16 },
  cardFull:  { borderRadius:8, padding:20, alignItems:'center', marginBottom:12 },
  row:       { flexDirection:'row', gap:12 },
  cardHalf:  { flex:1, borderRadius:8, padding:20, alignItems:'center' },
  cardNum:   { fontSize:24, fontWeight:'bold', color:C.gray1, marginBottom:4 },
  cardLbl:   { fontSize:14, color:C.gray3, textAlign:'center' },

  // Shared header
  formHeader:{ backgroundColor:C.gray6, paddingTop:60, paddingBottom:20, paddingHorizontal:24, alignItems:'center', position:'relative' },
  formHeaderTxt: { fontSize:18, fontWeight:'bold', color:C.gray1 },
  backBtnAbs:{ position:'absolute', left:24, bottom:20, padding:4 },
  backArrow: { fontSize:22, color:C.gray1, fontWeight:'bold' },

  // Form
  formBody:  { padding:24, paddingBottom:48 },
  label:     { fontSize:14, fontWeight:'bold', color:C.gray2, marginBottom:6, marginTop:16 },
  input:     { borderWidth:1, borderColor:C.gray4, borderRadius:6, paddingHorizontal:14, paddingVertical:12, fontSize:16, color:C.gray1 },
  inputMulti:{ height:100, paddingTop:12 },
  selectBtn: { flex:1, flexDirection:'row', alignItems:'center', justifyContent:'center', borderWidth:1, borderColor:C.gray4, borderRadius:6, paddingVertical:14, gap:8, marginTop:8 },
  selectDot: { width:8, height:8, borderRadius:4 },
  selectTxt: { fontSize:14, color:C.gray1 },
  saveBtn:   { marginTop:32, backgroundColor:C.gray1, borderRadius:6, paddingVertical:16, alignItems:'center' },
  saveBtnTxt:{ color:C.white, fontWeight:'bold', fontSize:14 },

  // Detail
  detailName:{ fontSize:20, fontWeight:'bold', color:C.gray1, marginBottom:8, marginTop:8 },
  detailDesc:{ fontSize:16, color:C.gray3, lineHeight:22, marginBottom:16 },
  detailInfo:{ fontSize:16, color:C.gray3, marginBottom:20 },
  dietTag:   { flexDirection:'row', alignItems:'center', alignSelf:'flex-start', borderRadius:100, paddingVertical:6, paddingHorizontal:14, gap:8 },
  tagDot:    { width:8, height:8, borderRadius:4 },
  tagTxt:    { fontSize:14, color:C.gray2 },
  detailActions: { padding:24, gap:12 },
  editBtn:   { backgroundColor:C.gray1, borderRadius:6, paddingVertical:16, alignItems:'center' },
  editBtnTxt:{ color:C.white, fontWeight:'bold', fontSize:14 },
  deleteBtn: { borderWidth:1, borderColor:C.gray1, borderRadius:6, paddingVertical:16, alignItems:'center' },
  deleteBtnTxt: { color:C.gray1, fontWeight:'bold', fontSize:14 },

  // Modal
  overlay:   { flex:1, backgroundColor:'rgba(0,0,0,0.5)', justifyContent:'center', alignItems:'center', padding:32 },
  modalBox:  { backgroundColor:C.white, borderRadius:8, padding:32, alignItems:'center', width:'100%' },
  modalTitle:{ fontSize:18, fontWeight:'bold', color:C.gray1, textAlign:'center', marginBottom:24, lineHeight:26 },
  modalCancelBtn:  { flex:1, borderWidth:1, borderColor:C.gray1, borderRadius:6, paddingVertical:14, alignItems:'center' },
  modalCancelTxt:  { fontWeight:'bold', color:C.gray1, fontSize:14 },
  modalConfirmBtn: { flex:1, backgroundColor:C.gray1, borderRadius:6, paddingVertical:14, alignItems:'center' },
  modalConfirmTxt: { fontWeight:'bold', color:C.white, fontSize:14 },

  // Feedback
  feedbackContainer: { flex:1, backgroundColor:C.white, alignItems:'center', justifyContent:'center', padding:32 },
  feedbackTitle: { fontSize:24, fontWeight:'bold', marginBottom:12 },
  feedbackMsg:   { fontSize:16, color:C.gray3, textAlign:'center', lineHeight:24, marginBottom:40 },
  feedbackIllus: { width:200, height:200, borderRadius:100, borderWidth:2, alignItems:'center', justifyContent:'center', marginBottom:48 },
});
