"use strict";
/* Podział pytań na działy według słów kluczowych. Baza w data.js zostaje bez zmian.
   Liczy się pierwszy pasujący wzorzec: najpierw w treści pytania, potem w treści razem z odpowiedziami. */
(function(){
/* wyjątki sprawdzane przed resztą, tylko w treści pytania */
const FIRST=[["log",/karnaugh|multipleks|automa(t|cie)|turinga|jednego bitu inf/i],["kod",/z kodów są|kodów? są/i],["kiesz",/^pamięć (bajtowa|ma )/i],["proc",/harvard|princeton|neumann|typowy komputer/i],["skok",/adres docelowy jest znany/i],["adr",/kod operacji pozwala/i]];
const T=[
 ["skok","Przewidywanie skoków",/predyk(tor|cj)|przewidyw|przewidzian|\bBTB|BTAC|\bPHT|\bBHR|\bBHT|korelac|korelując|adaptacja globalna|bufor powrotów|bufor\w* skoków|spowolnieni\w+ (wnoszone przez )?skok|scanPC|nextPC|histori\w+ (skok|wzorc)/i],
 ["wirt","Pamięć wirtualna",/stronic|segmentac|\bstron(y|a|ę|ie|ic)?\b(?! kodowa)|ramk\w+ (brudn|czyst)|ramka (w której|do której)|\bTLB|\bMMU|translacj|relokacj|fragmentac|adres (logiczny|fizyczny|efektywny)|adresu efektywnego na fizyczny|wirtualn|page fault|błąd ramki|segment(u|ów|y)\b|obszar wymiany|procedura wymiany|rejestr limitu|nieciągła alokacja|protekcji|żąda rozszerzenia/i],
 ["kiesz","Kieszenie i pamięć",/kiesze[nń]|cache|podręczn|asocjacyjn|lokalności odwołań|hierarchi\w+ pamięci|która pamięć|jaka pamięć|pamięć operacyjna|pamięci[ąa]? (operacyjną|masow)|CD-ROM|przeplot|charakterystyka pamięci|główna pamięć|pamięć przeszukiwana|prefetch|na zapas/i],
 ["przer","Przerwania i ochrona",/przerwa[nń]|przerwani|wyjąt(ek|k)|wektor statusu|poziom\w* zaufania|ochronę czasu|\bfork\b|\bexec\b/i],
 ["potok","Potok i superskalar",/poto(k|ku|kiem|kow\w+)\b|superpotok|superskalar|pesudosperskalar|hazard|przemianowyw|hyperthreading|spekulatywn|instrukcj\w+ (wykonawcz\w+ )?warunkow|predykat|opóźni(onego|enia)|ładowania-użycia|kolejną instrukcję tego samego|równoległy przebieg|SSE|MIMD|SIMD|instrukcji oczekujących|transkodowan|obej(ść|ści)|W-A-W|W-A-R|R-A-W/i],
 ["stos","Stos i podprogramy",/stos(u|em|ie|y)?\b|podprogram|prolog|epilog|łącznik|ramk(a|i|ę)\b|zmienne automatyczne|dane (statyczne|dynami)|sterta|\bCALL\b|\bPUSH|\bPOP\b|ze śladem/i],
 ["zmp","Liczby zmiennoprzecinkowe",/zmiennoprzecink|zmiennopozyc|\bFLP|mantys|wykładnik|skuch|IEEE|normalizacj|w zapisie naukowym/i],
 ["kod","Kodowanie informacji i liczb",/UTF|unicode|ASCII|\bBCD|\bNKB|\bU1\b|\bU2\b|znak-moduł|graya|kod(ów|y|u|em|zie|owani\w+)?\b(?! (operacji|programu))|heksadecym|odwzorowan|alfabet|język może|śródprzecink|stałoprzecink|\w+bajt to|bit\w* informacji|FFFEH|nadmiar|\bcarry|symbol\w+ binarn|różnych wartości|rożnych wartości|16-elem|reprezentacj|binarn\w+ jednostk|\bbajtu\b|liczb(y|a|ę) /i],
 ["log","Układy logiczne i ALU",/automa(t|cie|tu)|karnaugh|boolowsk|bramk|funkcj\w+ logiczn|multipleks|sumator|\bALU\b|arytmetyczno-logiczn|przerzutnik|mikroprogram|sekwenser|dodawani\w+ cyfr|jednego bitu|napięci|układ\w+ logiczn|przetwarza ten układ|sąsiednich pozycji/i],
 ["adr","Rozkazy i adresowanie",/adresowani|argument|rozkaz|instrukcj|tryb\w* adres|adres w rejestrze|adres rejestru|licznik|skok(u|i|iem|ów)?\b/i],
 ["proc","Budowa procesora i magistrale",/./]
];
const say=b=>b.p||b.c||(b.t?b.t.flat().join(" "):"");
const of={};
(window.PYTANIA||[]).forEach(q=>{
  const a=q.b.filter(b=>b.p).map(say).join(" "),b=q.b.map(say).join(" ")+" "+(q.o||[]).map(o=>o.t||o).join(" ");
  const f=s=>T.slice(0,-1).find(t=>t[2].test(s));
  of[q.id]=(FIRST.find(t=>t[1].test(a.trim()))||f(a)||(/n-?bit|harvard|princeton|neumann|magistral|procesor|komputer/i.test(a)?null:f(b))||T[T.length-1])[0];
});
window.DZIALY={of,list:T.map(t=>[t[0],t[1]])};
})();
