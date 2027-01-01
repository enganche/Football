// The wider football world as plain tables: more home clubs, eleven leagues abroad and more countries.
// Cities and countries are real; every club, arena and player is invented. Colours only hint at a place.
// One line a team: SHORT|name|city|arena|strength|pattern colours|shorts socks|emblem|own ground (else one is chosen and dressed in club colours)
export const INK = { r: '#d0202e', R: '#7d1433', b: '#1d50b6', n: '#14234f', s: '#6db3e6', w: '#f5f6f8', k: '#17191e', y: '#f6c81a', o: '#ef6d1c', g: '#148b4c', G: '#0d5138', p: '#5b2b8e', P: '#f29cc0', c: '#139ba4', t: '#c9a34b', a: '#8c94a1', l: '#7cc244', m: '#6f4228' };

const vn1 = `NBD|Ninh Bình Cố Đô|Ninh Bình|Sân Tràng An|82|yoke G t t|G G|temple
HTH|Hà Tĩnh Núi Hồng|Hà Tĩnh|Sân Hồng Sơn|78|solid r w w|r r|mountain
DNI|Đồng Nai Cù Lao|Biên Hòa|Bức Tường Vàng|79|sleeves y g g|g y|leaf|wall
BNQ|Bắc Ninh Quan Họ|Bắc Ninh|Sân Hội Lim|78|hoops p o w|p p|nonla
HCO|Hà Nội Cờ Đỏ|Hà Nội|Sân Phố Hàng|86|band r y y|r r|torch|hangday
SBN|Sài Gòn Bến Nghé|TP. Hồ Chí Minh|Sân Hợp Nhất|82|diag g w w|g w|ship|thongnhat`;
const vn2 = `TNT|Thái Nguyên Trà|Thái Nguyên|Sân Thái Nguyên|74|stripes G l w|G G|leaf|thainguyen
PTD|Phú Thọ Đất Tổ|Việt Trì|Sân Hùng Lô|75|zig m t t|m m|drum
LAV|Long An Vàm Cỏ|Tân An|Sân Ven Sông|73|waves c w w|w c|boat
NTT|Nha Trang Trầm|Nha Trang|Sân Hòn Chồng|75|fade b s w|b b|wave
BDG|Bình Dương Gốm|Thủ Dầu Một|Sân Lò Lu|76|center o w k|k o|vase
HYP|Hưng Yên Phố Hiến|Hưng Yên|Sân Phố Hiến|76|chev R y y|R R|lantern|pvf`;

const eng = `MSK|Manchester Sky|Manchester|Canal Street Arena|88|solid s w n|w s|ship|lantern
MYR|Merseyside Red|Liverpool|Dock Road|87|pins r R t|r r|crane
LRE|London Red|London|Foundry Road|88|sleeves r w n|w r|arrow|bowl
LWH|London White|London|White Mill Lane|83|solid w n n|n w|crown
NCT|Newcastle Tyne|Newcastle|Quayside Park|83|stripes k w s|k k|bridge
BIC|Birmingham Claret|Birmingham|Canal Park|82|sleeves R s y|w s|lion
BRS|Brighton Sea|Brighton|Pier Park|81|stripes b w y|b w|wave
MEB|Merseyside Blue|Liverpool|Tower Quay|79|yoke b w w|w b|tower
LCL|London Claret|London|Iron Bridge Park|79|band R s s|w R|bell
LRO|London Royal|London|Glasshouse Park|79|stripes r b y|b r|eagle
NTR|Nottingham Red|Nottingham|Trent Meadow|79|solid r w k|w r|tree
LTH|London Thames|London|Riverside Walk|78|sleeves w k r|k w|boat
MGD|Midlands Gold|Wolverhampton|Forge Road|77|solid o k k|k o|gear
LEW|Leeds White|Leeds|Owl Road|77|pins w b y|w w|owl
LEB|Leicester Blue|Leicester|Lantern Street|76|zig b n t|b b|fox
SQY|Southampton Quay|Southampton|Dockside|75|halves r w k|k r|anchor
SUW|Sunderland Wear|Sunderland|Lighthouse Road|75|stripes r w k|k k|lighthouse
SHS|Sheffield Steel|Sheffield|Hammer Lane|74|thin r w k|k r|sword`;
const esp = `BIL|Bilbao Rojo|Bilbao|Ría Vieja|83|stripes r w k|k k|bridge
SSM|San Sebastián Mar|San Sebastián|La Concha Alta|82|stripes b w w|w b|wave
SVB|Sevilla Blanco|Sevilla|Puerta del Río|80|pins w r r|w k|tower
SVV|Sevilla Verde|Sevilla|Los Naranjos|82|stripes g w w|w g|palm
CSO|Castellón Oro|Castellón|El Azulejo|83|solid y b b|y y|diamond
GNM|Girona Muralla|Girona|Cuatro Ríos|79|stripes r w y|r r|castle
VLN|Valencia Naranja|Valencia|La Acequia|79|sash w o k|k w|sun
VIG|Vigo Celeste|Vigo|Rías Baixas|78|solid s w r|w s|ship
PMT|Pamplona Toro|Pamplona|La Estafeta|77|solid r n n|n k|bull
PMI|Palma Isla|Palma|Son Molí|77|diag r k y|k k|palm
MSR|Madrid Sur|Madrid|Campo del Sur|76|fade b n w|b b|hammer
VTZ|Vitoria Zorro|Vitoria|Paseo Verde|76|stripes b w w|b w|fox
LPS|Las Palmas Sol|Las Palmas|Siete Mares|75|chev y b b|b y|volcano
ZGL|Zaragoza León|Zaragoza|Puente de Piedra|74|solid w b b|b w|lion
CNF|A Coruña Faro|A Coruña|Torre Blanca|74|thin b w w|b b|lighthouse
GRR|Granada Roja|Granada|La Vega|73|hoops r w w|b r|flower
VLL|Valladolid Lila|Valladolid|Campo Grande|73|stripes p w w|p p|crown`;
const ita = `NVS|Napoli Vesuvio|Napoli|Stadio del Golfo|87|solid s w n|w s|volcano|bowl
MIZ|Milano Azzurro|Milano|I Navigli|87|stripes b k t|k k|castle|towers
BGA|Bergamo Alta|Bergamo|Città Alta|84|stripes b k w|k k|mountain
RMP|Roma Porpora|Roma|Sette Colli|83|fade R o y|w k|forum|ring
RMC|Roma Celeste|Roma|Sette Colli|82|yoke s w n|w w|eagle|ring
FIV|Firenze Viola|Firenze|Lungarno|82|solid p w w|p p|lily
BOT|Bologna Torri|Bologna|I Portici|81|stripes r n w|w n|tower
CML|Como Lago|Como|Riva Nord|80|waves b w w|b b|wave
TRG|Torino Granata|Torino|Campo Mole|78|solid R w w|w k|sword
UDF|Udine Freccia|Udine|Piazza Friuli|77|halves w k k|k w|arrow
PRC|Parma Croce|Parma|Via Emilia|76|cross w k y|k w|cross
CGO|Cagliari Onda|Cagliari|Molo Sud|76|halves R n w|n n|fish
GNL|Genova Lanterna|Genova|Porto Antico|76|halves r n y|n r|lighthouse
LCS|Lecce Sole|Lecce|Salento|75|stripes y r b|b b|sun
VRM|Verona Mura|Verona|L'Anfiteatro|75|sash b y y|b b|bridge
GNB|Genova Blu|Genova|Porto Antico|74|band b w r|w b|ship
VZL|Venezia Laguna|Venezia|Isola Verde|74|chev G o w|G k|boat
PLR|Palermo Rosa|Palermo|Conca d'Oro|74|solid P k k|k k|flower`;
const ger = `MNR|München Rot|München|Isarpark|90|pins r R w|r r|lion|lantern
LKR|Leverkusen Rot|Leverkusen|Rheinufer|86|halves k r w|k r|gear
LZM|Leipzig Messe|Leipzig|Messepark|84|sleeves w r n|r w|book
FFT|Frankfurt Turm|Frankfurt|Waldpark|83|stripes k w r|k k|tower
STR|Stuttgart Ross|Stuttgart|Neckarpark|83|band w r k|w w|horse
FRW|Freiburg Wald|Freiburg|Dreisam|80|stripes r k w|k r|tree
GLG|Gladbach Grün|Mönchengladbach|Nordpark|79|center w g k|w w|leaf
BRH|Bremen Hansa|Bremen|Weserbogen|79|diag g w o|g w|ship
WBG|Wolfsburg Grün|Wolfsburg|Mittelland|78|chev l G w|w l|wolf
BLR|Berlin Rot|Berlin|Alte Försterwiese|78|solid r y w|w r|hammer
HAM|Hamburg Hafen|Hamburg|Elbdeich|78|solid w b r|r b|anchor
MNZ|Mainz Karneval|Mainz|Rosengasse|78|halves r w w|w r|bell
KLD|Köln Dom|Köln|Rheinwiese|77|yoke w r r|w r|castle
AGZ|Augsburg Zirbel|Augsburg|Lechfeld|76|band w g r|w w|flower
BLB|Berlin Blau|Berlin|Havelpark|76|stripes b w w|w b|bear|ring
RHB|Ruhr Blau|Gelsenkirchen|Zeche Nord|76|solid b w w|w b|torch
HNK|Hannover Klee|Hannover|Maschsee|73|solid g k w|k k|clover`;
const fra = `MSL|Marseille Phare|Marseille|Vieux Port|84|solid w s s|w s|lighthouse|gold
MCR|Monaco Rocher|Monaco|Le Rocher|84|diag r w t|r r|crown
LYL|Lyon Lumière|Lyon|Deux Fleuves|82|center w r b|w w|lantern
LLB|Lille Beffroi|Lille|La Citadelle|82|solid r n w|n r|tower
NCA|Nice Azur|Nice|Baie des Palmes|80|stripes r k w|k k|palm
LNM|Lens Mine|Lens|Fosse Neuf|80|stripes y r k|k r|hammer
RNB|Rennes Bretagne|Rennes|Route du Nord|79|fade r k w|k r|cross
SBR|Strasbourg Rhin|Strasbourg|La Petite Île|79|yoke b w w|w b|crane
TLV|Toulouse Violet|Toulouse|Île Rose|78|solid p w w|p p|flower
BRO|Brest Océan|Brest|La Rade|78|solid r w w|w r|wave
NTL|Nantes Loire|Nantes|Bords de Loire|76|solid y g g|g y|ship
BDV|Bordeaux Vigne|Bordeaux|Les Quinconces|75|chev n w w|w n|grape
ETV|St-Étienne Vert|Saint-Étienne|Le Puits|75|hoops g w w|g g|gear
RMS|Reims Sacre|Reims|La Craie|75|sleeves r w w|w r|castle
MPS|Montpellier Sud|Montpellier|L'Écusson|74|solid n o w|n o|sun
LHM|Le Havre Marine|Le Havre|Bassin du Roi|74|halves s n w|n s|anchor
MTZ|Metz Grenat|Metz|Saint-Symphorien|73|solid R w w|w R|diamond`;
const jpn = `KBU|Kobe Ushi|Kobe|Minato Park|81|solid R w w|R R|bull
YKM|Yokohama Minato|Yokohama|Bay Wing|80|solid b w r|w r|anchor|ring
HRM|Hiroshima Momiji|Hiroshima|Peace Garden|80|solid p w w|p p|maple
KWU|Kawasaki Umi|Kawasaki|Tama Riverside|80|stripes s k w|w s|wave
SAK|Saitama Akai|Saitama|Midori Field|80|solid r k w|w k|diamond|arch
KSS|Kashima Shika|Kashima|Kita Forest|80|sleeves R n w|n R|deer
OSM|Osaka Momo|Osaka|Naniwa Park|79|stripes P n w|n P|flower
NGK|Nagoya Kin|Nagoya|Castle Field|78|pins r y y|r r|castle
KYM|Kyoto Murasaki|Kyoto|Kamo Bank|78|check p P w|w p|lantern
OSA|Osaka Ao|Osaka|Senri Oka|78|stripes b k t|k b|bolt
SZF|Shizuoka Fuji|Shizuoka|Suruga Bay|76|chev o w b|w o|mountain
NGT|Niigata Toki|Niigata|Shinano Bend|76|sash o b w|b o|crane
FKT|Fukuoka Tori|Fukuoka|Hakata Oka|76|solid n a w|n n|falcon
SPY|Sapporo Yuki|Sapporo|Kita Dome|75|thin r k w|r r|snow
SDI|Sendai Inaho|Sendai|Hirose Park|74|solid y b r|b y|rice`;
const kor = `ULB|Ulsan Bada|Ulsan|Taehwa Riverside|80|stripes b y w|w b|fish
JJH|Jeonju Hanok|Jeonju|Hanok Field|80|yoke g l w|g g|temple
SOH|Seoul Horangi|Seoul|Namsan Park|79|stripes r k y|k r|tiger|arch
PHS|Pohang Soe|Pohang|Yeongil Bay|78|hoops r k w|k r|gear
DJB|Daejeon Byeol|Daejeon|Gapcheon|78|halves R g w|R R|star
SEG|Seoul Hangang|Seoul|Ttukseom|77|waves n s w|n n|bridge
SWS|Suwon Seong|Suwon|Paldal Gate|77|solid b w r|w b|castle
GJB|Gwangju Bit|Gwangju|Mudeung|77|solid y r r|y y|torch
JJD|Jeju Dol|Jeju|Halla View|77|solid o k w|o o|volcano|cliff
ICD|Incheon Deungdae|Incheon|Songdo Shore|76|stripes b k w|k b|lighthouse
DGH|Daegu Haneul|Daegu|Palgong|76|fade s b w|s s|sun
BSG|Busan Galmae|Busan|Gwangan|75|solid r w w|r r|falcon`;
const ksa = `RYQ|Riyadh Saqr|Riyadh|Qasr Al Rimal|86|sleeves b w w|b b|falcon|gold
RYS|Riyadh Shams|Riyadh|Najd Park|84|solid y n n|n y|sun
JDW|Jeddah Amwaj|Jeddah|Corniche Park|85|stripes y k k|k y|wave|gold
JDN|Jeddah Nakhla|Jeddah|Red Sea Park|83|solid g w w|w g|palm
DMB|Dammam Bahr|Dammam|Gulf Shore|80|solid r g w|g r|ship
KHL|Khobar Lulu|Khobar|Half Moon Bay|79|yoke w g t|g w|diamond
RYF|Riyadh Sayf|Riyadh|Diriyah Gate|79|solid w R r|w w|sword
BRW|Buraidah Wahat|Buraidah|Qassim Oasis|79|solid r y y|r r|tree
AHN|Al Ahsa Nar|Al Ahsa|Oasis Park|77|chev l b w|b l|flame
ABJ|Abha Jabal|Abha|Asir Heights|75|solid k r w|k k|mountain
TFW|Taif Ward|Taif|Rose Valley|75|solid P G w|G P|flower
HLK|Hail Karam|Hail|Aja Park|75|solid c w t|c c|lantern
YNM|Yanbu Mina|Yanbu|Pearl Harbour|75|halves n y w|n n|anchor
TBK|Tabuk Nujum|Tabuk|Star Desert|74|fade p n t|p n|star
JZM|Jazan Marjan|Jazan|Coral Coast|74|waves o w c|w o|fish
NJQ|Najran Qasr|Najran|Old Citadel|74|zig m t t|m m|castle`;
const usa = `MIP|Miami Palm|Miami|Ocean Drive|84|solid P k k|P P|palm|bowl
LAS|LA Sunset|Los Angeles|Sunset Hill|82|center k t t|k k|sun|arch
NYH|New York Harbor|New York|Hudson Yard|80|solid s n o|s n|torch|bowl
SEE|Seattle Emerald|Seattle|Rainier Field|80|yoke l b b|b l|tree
ATP|Atlanta Peach|Atlanta|Peachtree|80|stripes R k t|k R|flower|lantern
CNC|Cincinnati Crown|Cincinnati|River Bend|80|halves o b w|b o|crown
PLB|Philly Bell|Philadelphia|Delaware Park|79|center n t t|n n|bell
JFR|Jersey Forge|Newark|Passaic|78|solid w r y|r w|hammer
LAW|LA Wave|Los Angeles|Pier Nine|78|sash w n y|w w|wave
ORV|Orlando Violet|Orlando|Lake Park|78|solid p y w|p p|bolt
PDX|Portland Rose|Portland|Cedar Park|77|check G l y|G G|flower
CHW|Chicago Wind|Chicago|Lakefront|77|band r n w|r r|star
HSO|Houston Orbit|Houston|Mission Park|76|solid o k w|k o|rocket
DLP|Dallas Prairie|Dallas|Longhorn Field|76|hoops r w n|n r|bull
BTA|Boston Anchor|Boston|Harborwalk|76|solid n r w|n n|anchor
DVP|Denver Peak|Denver|Front Range Park|75|sleeves R s w|R R|mountain`;
const arg = `BAO|Buenos Aires Oro|Buenos Aires|El Riachuelo|83|band b y y|b b|ship|bowl
BAR|Buenos Aires Rojo|Buenos Aires|El Bajo|84|sash w r k|k w|falcon|ring
AVC|Avellaneda Cielo|Avellaneda|El Puente|82|stripes s w k|k k|star
AVF|Avellaneda Fuego|Avellaneda|El Puente|80|solid r w b|r r|flame
RSZ|Rosario Azul|Rosario|Costa Alta|80|stripes b y y|b b|sun
CBS|Córdoba Sierra|Córdoba|La Cañada|80|stripes n w w|n n|mountain
LPR|La Plata Roja|La Plata|Las Diagonales|80|stripes r w k|k r|lion
RSN|Rosario Negro|Rosario|El Parque|79|halves r k w|k k|boat
MZV|Mendoza Viña|Mendoza|Los Andes|79|band n w w|n n|grape
CBC|Córdoba Celeste|Córdoba|Barrio Alto|78|solid s w w|w s|bell
TCJ|Tucumán Jardín|Tucumán|El Cañaveral|77|stripes s w o|w w|flower
LPB|La Plata Bosque|La Plata|La Arboleda|76|band w n n|w w|tree
SFR|Santa Fe Río|Santa Fe|La Laguna|76|stripes r w w|w k|fish
MDP|Mar del Plata Sal|Mar del Plata|Las Olas|74|solid g y w|g g|wave
SLC|Salta Cerro|Salta|La Quebrada|73|solid c w w|w c|horse
BBF|Bahía Blanca Faro|Bahía Blanca|El Muelle|73|chev y k k|k y|lighthouse`;
const bra = `RJR|Rio Rubro|Rio de Janeiro|Guanabara|87|hoops r k w|w r|sun|bowl
SPV|São Paulo Verde|São Paulo|Parque Novo|87|solid g w w|w g|leaf|arch
RJG|Rio Grená|Rio de Janeiro|Guanabara|83|stripes R G w|w w|mountain|bowl
RJN|Rio Noturno|Rio de Janeiro|Estação Norte|82|stripes k w w|k k|moon
SPP|São Paulo Preto|São Paulo|Zona Leste|82|solid w k r|k w|gear
SPC|São Paulo Café|São Paulo|Alto do Morro|82|band w r k|w w|bean
BHM|BH Montanha|Belo Horizonte|Lagoa Norte|82|stripes k w t|k w|wolf
BHA|BH Azul|Belo Horizonte|Lagoa Sul|82|solid b w w|w b|diamond
PAC|Porto Alegre Céu|Porto Alegre|Beira Norte|81|stripes s k w|k w|horse
PAS|Porto Alegre Sul|Porto Alegre|Beira Sul|81|solid r w w|w w|flame
SDA|Salvador Axé|Salvador|Baía de Todos|80|sash w r b|b r|drum
FTJ|Fortaleza Jangada|Fortaleza|Praia Grande|80|stripes r b w|b r|boat
SNP|Santos Praia|Santos|Vila do Porto|79|solid w k t|w w|fish
BGT|Bragança Touro|Bragança|Vale Alto|79|solid w r r|w w|bull
RJA|Rio Âncora|Rio de Janeiro|Morro do Cais|78|sash k w r|k k|anchor
CWP|Curitiba Pinho|Curitiba|Parque Barigui|78|hoops r k w|k r|tree
RCF|Recife Frevo|Recife|Boa Vista|77|check r y k|k k|flower
GYF|Goiânia Falcão|Goiânia|Serra Clara|75|yoke g w w|g g|falcon
CBO|Cuiabá Onça|Cuiabá|Pantanal|74|solid G y y|G G|tiger
BLC|Belém Açaí|Belém|Mangal Novo|74|halves n w w|n n|leaf`;

// SHORT|name|strength|pattern colours|shorts socks|emblem|country number|own ground
const nat = `DUC|Đức|87|center w k r|k w|eagle|8|wall
TBN|Tây Ban Nha|88|pins r y y|n n|castle|9|bowl
ITA|Ý|84|solid b w w|w b|star|10|towers
THL|Thái Lan|78|yoke n r w|n n|temple|11
HAN|Hàn Quốc|82|fade r k w|k r|tiger|12|arch
KSA|Ả Rập Xê Út|79|solid w g g|g w|palm|13|gold
MYX|Mỹ|81|sleeves w n r|n w|eagle|14|bowl
NED|Hà Lan|86|solid o k w|w o|lion|15|lantern
BIX|Bỉ|84|diag r k y|r r|crown|16
CRO|Croatia|84|check w r b|w b|diamond|17
DEN|Đan Mạch|82|cross r w w|w r|ship|18
SUI|Thụy Sĩ|82|solid r w w|w r|cross|19
NOY|Na Uy|83|cross r n w|w n|boat|20
BLN|Ba Lan|80|band w r r|r w|eagle|21
THK|Thổ Nhĩ Kỳ|82|band r w w|r r|moon|22
URU|Uruguay|84|solid s k w|k k|sun|23|ring
COL|Colombia|84|zig y n r|n r|bean|24
ECU|Ecuador|82|yoke y b r|b r|volcano|25
MXC|Mexico|82|chev g w r|w r|falcon|26|bowl
CAN|Canada|81|halves r R w|r r|maple|27
MRC|Maroc|85|pins r G g|g r|star|28
SNG|Senegal|83|center w g y|w w|lion|29
NGR|Nigeria|81|zig l G w|G l|falcon|30
AIC|Ai Cập|80|solid r k w|w k|forum|31
GHA|Ghana|79|solid w k y|w w|star|32
IRN|Iran|81|solid w r g|w w|lion|33
UCC|Úc|80|sash y g g|g y|sun|34
QAT|Qatar|77|zig R w w|R R|falcon|35|gold
IND|Indonesia|77|sleeves r w w|w r|falcon|36|ring
MYS|Malaysia|76|stripes y k r|y y|tiger|37
PHI|Philippines|75|sash b r y|b b|sun|38
SGP|Singapore|73|halves r w w|r r|lion|39
CPC|Campuchia|71|band b r w|b b|temple|40
LAO|Lào|69|chev r b w|b r|flower|41
MYM|Myanmar|71|diag r w y|r r|star|42
UZB|Uzbekistan|80|band w s g|w w|crown|43`;

const rows = (s) => s.split('\n').map((l) => l.split('|'));
/** a league: key, name, country number, clubs made earlier that belong to it, new clubs */
export const LEAGUE_ROWS = { v1: rows(vn1), v2: rows(vn2), eng: rows(eng), esp: rows(esp), ita: rows(ita), ger: rows(ger), fra: rows(fra), jpn: rows(jpn), kor: rows(kor), ksa: rows(ksa), usa: rows(usa), arg: rows(arg), bra: rows(bra) };
export const NAT_ROWS = rows(nat);
export const LEAGUES = [
  { id: 'v1', name: 'Ngoại Hạng Việt', nat: 7 }, { id: 'v2', name: 'Hạng Nhất Việt', nat: 7 }, { id: 'nat', name: 'Đội tuyển' },
  { id: 'eng', name: 'Anh', nat: 0, old: ['hjo', 'sim'] }, { id: 'esp', name: 'Tây Ban Nha', nat: 9, old: ['gau', 'cbr', 'tor'] }, { id: 'ita', name: 'Ý', nat: 10, old: ['ryu', 'val'] }, { id: 'ger', name: 'Đức', nat: 8, old: ['vkg'] }, { id: 'fra', name: 'Pháp', nat: 4, old: ['gal'] },
  { id: 'jpn', name: 'Nhật Bản', nat: 3, old: ['tsu'] }, { id: 'kor', name: 'Hàn Quốc', nat: 12 }, { id: 'ksa', name: 'Ả Rập Xê Út', nat: 13 }, { id: 'usa', name: 'Mỹ', nat: 14 }, { id: 'arg', name: 'Argentina', nat: 5 }, { id: 'bra', name: 'Brasil', nat: 1 },
  { id: 'oth', name: 'Nước khác', old: ['tem', 'bri'] },
];
/** how many of a league's players are from the country itself, and where the others come from */
export const MIX = {
  eng: [.42, [4, 1, 9, 6, 5, 15, 16, 18, 20, 17, 28, 29, 30, 2, 12, 3, 23]], esp: [.62, [5, 1, 23, 24, 4, 6, 28, 17, 22, 26]], ita: [.55, [5, 1, 4, 17, 15, 19, 21, 18, 23, 30]], ger: [.6, [19, 4, 15, 18, 22, 3, 12, 16, 21, 0]], fra: [.62, [29, 2, 28, 1, 5, 6, 16, 32, 30]],
  jpn: [.84, [1, 1, 12, 24, 34, 20]], kor: [.86, [1, 1, 24, 34, 3, 30]], ksa: [.62, [1, 5, 6, 4, 28, 29, 17, 23, 31]], usa: [.56, [26, 27, 5, 1, 24, 25, 0, 30, 12]], arg: [.9, [23, 24, 25, 26]], bra: [.88, [5, 23, 24, 25]],
};
// surnames for the new squads, by country number: [beginnings, endings]
export const SOUND = [
  ['Ash,Black,Brad,Burn,Cald,Carl,Chad,Clay,Cren,Dal,Den,Dun,Elm,Fair,Gar,Hal,Hart,Hazel,Hol,Kirk,Lang,Lock,Mill,Nor,Oak,Pem,Ral,Red,Shel,Stan,Thorn,Wake,West,Win', 'worth,ley,ford,well,field,wood,man,by,more,croft,ton,ham,stone,gate,ridge,wick,shaw,bourne,combe,dale'],
  ['Adr,Ald,And,Arl,Cland,Dan,Den,Edm,Erm,Fab,Gen,Gil,Jad,Jan,Jos,Jur,Luc,Mar,Nat,Ol,Rob,Ron,Rub,Sid,Val,Vand,Wal,Wand,Wel,Zen', 'ilson,inho,ivaldo,ildo,andro,enir,imar,elton,erson,ival,ismar,oel,ilton,emir,evaldo'],
  ['Koua,Kona,Baka,Dia,Zoko,Gba,Soua,Ama,Boka,Tia,Yao,Kou,Dro,Sere', 'dio,mba,kro,yo,ssan,goré,ra,lo,ko,bi,mé,né,tou'],
  ['Ao,Fuji,Fuku,Haya,Hira,Ishi,Iwa,Kita,Kuro,Matsu,Mina,Miya,Mizu,Mori,Naka,Nishi,Oka,Saka,Shira,Sugi,Taka,Tani,Yama,Yoshi', 'moto,shima,kawa,da,hara,no,mura,zaki,gawa,oka,guchi,yama,sawa,tani,bashi,mizu,uchi,nami'],
  ['Bel,Beau,Bour,Bri,Cha,Cler,Cour,Del,Du,Fon,Gar,Gir,Gran,La,Le,Mar,Mon,Pel,Pre,Ri,Rou,Vau,Ver,Vil', 'mont,lier,rand,vigne,dreau,court,tier,noir,ville,champ,gnon,sart,taine,val,bert,don,zac,reau'],
  ['Al,Bal,Bar,Ber,Bian,Cas,Ce,Cor,Del,Es,Fer,Gal,Gi,Le,Lu,Ma,Mon,Ol,Pa,Ro,Sa,Ta,Val,Vi', 'dini,etti,maro,rano,sari,tero,vedra,zano,quera,llo,chelli,guez,bo,rrizo,lenza,sso,nardi,pietra'],
  ['Al,Bar,Car,Fer,Gon,Lou,Mar,Pin,Ri,Tei,Vas,Sam,Mou,Cou', 'reira,valho,ceda,queira,tinho,medo,galves,veira,xeira,ro,paio,conde'],
  ['Văn ,Minh ,Quang ,Đức ,Hữu ,Tuấn ,Công ,Xuân ,Hoàng ,Thanh ,Đình ,Ngọc ,Trọng ,Bá ,Việt ,Hồng ,Duy ,Gia ,Mạnh ,Tấn ,Nhật ,Phúc ,Anh ,Khắc ', 'Khôi,Kiệt,Lộc,Tín,Nhân,Phát,Trí,Bách,Khang,Thiện,Hiếu,Luân,An,Tùng,Sơn,Bình,Thắng,Đạt,Phong,Lực,Nghĩa,Quý,Vương,Khải,Thịnh,Nam,Vinh,Quốc'],
  ['Bach,Berg,Birk,Brand,Buch,Eber,Eisen,Falk,Feld,Frei,Grün,Hart,Hoff,Kess,Kirch,Korn,Lind,Nord,Rosen,Sand,Schön,Stein,Vogel,Wald,Wein,Winter', 'mann,berg,hauer,ler,feld,brück,rich,meier,bach,stein,hardt,wald,hofer,ner,huber,horst,thal,kamp'],
  ['Al,Ar,Be,Bal,Cal,Car,Es,Gar,Gon,Le,Lo,Mar,Men,Mon,Na,Or,Pa,Ri,Sal,San,Te,Va,Vi,Za', 'varo,cedo,dera,riba,lana,mendi,quena,tega,zano,rales,doza,barri,lbán,nares,rueta,ñero,gorri,vero,ceta'],
  ['Bal,Bar,Bel,Ber,Cas,Col,Con,Dal,Fal,Fer,Fio,Gal,Gri,Lom,Man,Mar,Mon,Pel,Ros,Sal,San,Tor,Val,Ver', 'dini,etti,ardi,elli,oni,ucci,ano,ini,asco,aldi,ese,otti,acci,ante,esi,ugno,ari,ieri'],
  ['Thana,Kitti,Phan,Sura,Chana,Adi,Wira,Nara,Pong,Thita,Ana,Sutthi', 'wat,chai,pong,sak,kon,rit,phon,thep,korn,nan'],
  ['Kim ,Lee ,Park ,Choi ,Jung ,Kang ,Cho ,Yoon ,Jang ,Lim ,Han ,Oh ,Seo ,Shin ,Kwon ,Ahn ,Song ,Ryu ,Hong ,Moon ', 'Do-yul,Si-on,Ha-jun,Ye-jun,Tae-yul,Gyu-min,Jae-ha,Dae-han,Yu-chan,Ro-un,Geon-u,Hyeok,Woo-bin,In-seo,Ji-an,Chan-sol,Min-gi,Seon-ho,Ju-won,Eun-ho'],
  ['Al-Ba,Al-Da,Al-Fa,Al-Gha,Al-Ha,Al-Ja,Al-Ka,Al-Ma,Al-Na,Al-Qa,Al-Ra,Al-Sa,Al-Sha,Al-Ta,Al-Za,Al-Mu,Al-Hu', 'rbi,dani,hmi,ssani,mri,sri,wadi,lidi,rashi,zmi,ydi,tani,qri,jhi,lawi,nimi,birri,khili'],
  ['Ander,Bar,Brock,Cal,Carl,Colt,Dal,Daw,Ells,Flem,Gard,Har,Hend,Jack,Kell,Law,Mad,Mor,Park,Pres,Ram,Rod,San,Tay,Wal,Wes', 'son,ley,ton,ner,ston,ford,man,rick,ell,ard,ins,way,more,kins,den,ris'],
  ['Van Dam,Van Bree,De Haa,Van Loo,De Wit,Boer,Kuip,Dijk,Hoek,Vis,Meer,Schol,Brou','n,ma,stra,ers,sen,huis,man,veld,ter,wijk'],
  ['Van Acke,De Mey,Lam,Mee,Ver,Clae,Wou,Der,Pee,Goo,Jans','r,brecht,tens,haegen,ssens,ters,court,straete,roux,len'],
  ['Bari,Kova,Petri,Juri,Mari,Vuko,Babi,Toma,Rado,Ili,Lon,Mata','čević,ković,nović,lović,rić,jević,nčić,tić,nić'],
  ['Ander,Chris,Mor,Niel,Ras,Sören,Lund,Holm,Kjær,Dal,Bjerre,Thom','sen,tensen,gaard,mussen,strup,berg,bæk,holt,lund,skov'],
  ['Zim,Brun,Keller,Ammer,Stei,Frei,Lüt,Wid,Egli,Am,Gra,Zur','mann,ner,hofer,ger,fluh,mer,bühl,ler,matt,stocker'],
  ['Hau,Berg,Mos,Hel,Strand,Nor,Eide,Sand,Lie,Fjell,Dal,Vest','gen,heim,bakken,vik,land,stad,sen,rud,dal,nes'],
  ['Kowa,Nowi,Wró,Wiś,Kra,Dąb,Woj,Maz,Gór,Paw,Gra,Jan','lski,dowicz,niewski,rowski,ciak,ulski,ecki,kowski,bowski,lak'],
  ['Yıl,Kaya,Demir,Çeli,Öz,Ayd,Ars,Kor,Şahi,Tür,Ak,Gün','maz,oğlu,can,koğlu,türk,ın,lan,kmaz,n,taş,soy,doğan'],
  ['Sua,Goro,Vale,Are,Ben,Tor,Bia,Rodri,Ola,Pere,Mén,Lar','rena,llo,nez,verde,jo,dala,rra,ña,guez,vera,yra,bres'],
  ['Cas,Lón,Mos,Ari,Zulu,Res,Bar,Can,Ace,Mon,Car,Ben','taño,dera,quera,as,aga,trepo,rios,tillo,vedo,doba,riel,yos,osa'],
  ['Val,Cabe,Este,Pre,Quin,Angu,Mera,Pa,Cas,Mén,Gru,Sola','divieso,zas,ves,zado,tana,lo,dez,ezo,tillo,ches,cay,no'],
  ['Her,Gua,Olv,Lo,Rey,Agui,Var,Pi,Cha,Mon,Zár,San','nández,jardo,era,mas,nes,rre,gas,neda,vez,tes,ate,doval'],
  ['Tremb,Gagn,Mac,Ross,Cam,Fras,Bouch,Lab,Mor,Bel,John,Mill','lay,on,iter,eron,er,ard,elle,ett,anger,ston,ar,ins'],
  ['Bel,Ben,Zer,El Ha,Kha,Ama,Taz,Ouaz,Rah,Lah,Sai,Cha','nani,atia,rbi,ddadi,mane,llouf,loui,nassi,mri,zzani,ddi,ïdi'],
  ['Dia,Ndo,Ndi,Sar,Cis,Gad,Mba,Kou,Sen,Fay,Diou,Thi','llo,ng,aye,ré,ssé,ye,ck,bé,ghor,e,fe,am'],
  ['Osa,Igbo,Ibe,Chima,Oko,Ade,Nwa,Eze,Oni,Ola,Uche,Bala','gie,kwe,dike,mba,yemi,nkwo,kemi,yeka,sanu,nna,gun,tunde'],
  ['El Sha,Mah,Abdel,Mos,Ash,Soli,Rama,Gab,Zid,Fat,Kam,Naw','mmy,rous,hamid,safi,our,man,dan,er,wan,hy,el,ziri'],
  ['Abo,Par,Kwa,Asa,Men,Boa,Ama,Ofo,Owu,Ade,Bed,Nke','agye,ntiri,rko,nte,nsu,teng,nkwa,ri,mpo,ina,du,tia'],
  ['Kari,Rahi,Mora,Sho,Naj,Farha,Mou,Bah,Ham,Nou,Soha,Tava','mi,rami,jaei,fi,di,savi,zadeh,ri,rali,koli,nian'],
  ['Mac,Irv,Ryd,Bur,Good,Har,Dun,Kel,Met,Row,Sou,Tay','ley,by,an,gess,child,court,nell,low,wood,den,thern,son'],
  ['Al-Hab,Al-Mar,Al-Kuw,Al-Sul,Al-Mis,Al-Nai,Al-Thaw,Al-Obai','ri,ran,ari,aiti,adi,mi,nad,dli'],
  ['Pra,Adi,Sura,Her,Wira,Budi,Ari,Suka,Har,Nugro,Setia,Wija','tama,jaya,wan,man,nata,anto,yanto,putra,tono,ho,karta'],
  ['Aiman ,Farid ,Faiz ,Azlan ,Hazwan ,Kamal ,Nizam ,Zaki ,Amir ,Danial ,Irfan ,Hakim ','Halim,Roslan,Rashid,Aziz,Nordin,Yusof,Latif,Zainal,Ismail,Bakri,Salleh,Osman'],
  ['San,Rey,Man,Agui,Del Ro,Mari,Bala,Cru,Vil,Dela Cru,Sal,Mag','tos,nes,galo,naldo,sario,ano,gtas,lona,zado,sino,say,bag'],
  ['Faris ,Haris ,Irwan ,Shah ,Razif ,Nazri ,Adam ,Hafiz ,Zul ,Fikri ','Ramli,Harun,Salim,Kassim,Nasir,Yazid,Rahman,Jamal,Idris'],
  ['Chan ,Sok ,Keo ,Prak ,Nhem ,Tith ,Kong ,Lim ,Orn ,Sin ,Meas ,Chea ','Samnang,Pisey,Dara,Vannak,Bunroeun,Sovan,Rithy,Makara,Kosal,Veasna'],
  ['Bounma,Phouth,Kham,Somch,Souli,Vong,Xay,Phet,Sinh,Inth','savath,vilay,sone,phone,sack,dalay,keo,lath,avong,isane'],
  ['Aung ,Kyaw ,Maung ,Zaw ,Hein ,Win ,Thiha ,Nay ,Lwin ,Ye ,Htet ,Than ','Moe,Naing,Htet,Min,Oo,Lin,Tun,Soe,Htun,Zin'],
  ['Karim,Rahim,Sobir,Yusup,Tosh,Nor,Bek,Islom,Abdu,Murod,Qodir,Ziyo','ov,boev,jonov,aliev,murotov,qulov,ullaev,nazarov,bekov,zoda'],
].map((x) => x.map((y) => y.split(',')));
/** skin from, skin to, hair colours for countries 12 and up */
export const TONES = [[0, 1, [0, 1]], [2, 5, [0, 1]], [0, 5, [0, 1, 2, 3, 4]], [0, 4, [2, 3, 4, 5]], [0, 5, [1, 2, 3, 4]], [0, 1, [1, 2, 3]], [0, 1, [3, 4, 5, 6]], [0, 4, [1, 2, 3, 4]], [0, 1, [3, 4, 5, 6]], [0, 1, [2, 3, 4, 5]], [1, 2, [0, 1, 2]], [0, 3, [0, 1, 2]], [1, 5, [0, 1]], [2, 5, [0, 1]], [1, 3, [0, 1]], [0, 5, [1, 2, 3, 4]], [1, 4, [0, 1]], [5, 6, [0, 1]], [5, 6, [0, 1]], [2, 4, [0, 1]], [5, 6, [0, 1]], [1, 3, [0, 1]], [0, 2, [2, 3, 4, 5]], [2, 6, [0, 1]], [1, 3, [0, 1]], [1, 4, [0, 1]], [1, 3, [0, 1, 2]], [1, 4, [0, 1]], [2, 4, [0, 1]], [1, 3, [0, 1]], [2, 4, [0, 1]], [0, 2, [0, 1, 2]]];
