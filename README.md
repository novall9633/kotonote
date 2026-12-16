# Kotonote

Japanese for Korean speakers, starting from the sounds they already know.
한국인이 이미 아는 한자음으로 하루 다섯 단어씩 배우는 일본어 웹 앱이에요.

https://kotonote.tech

## 무엇을 하나요

- 한자 하나마다 일본어 읽기와 한국 한자음을 나란히 보여 줘요. (約束: やく·そく / 약·속)
- 하루 다섯 단어를 배우고, 뜻과 읽기 문제를 풀어요. 틀린 문제는 마지막에 한 번 더 나와요.
- 맞힐 때마다 1 · 3 · 7 · 14 · 30일 뒤에 다시 물어봐요.
- 히라가나와 가타카나를 한 줄씩 듣고, 따라 쓰고, 안 보고 써요. 글자마다 어느 한자에서 왔는지도 보여 줘요.
- 마우스나 손가락으로 글자를 보고 따라 쓰거나, 소리만 듣고 받아써요. 히라가나나 한자로 쓰면 맞는 글자인지, 획순이 맞는지 알려 줘요.
- 한자음 받침으로 일본어 끝소리를 짐작하는 ‘소리 규칙’을 모아 뒀어요.
- 단어장에서 찾고, 나만의 메모를 적을 수 있어요.

## 구조

빌드 도구 없이 HTML, CSS, JavaScript만 써요. `index.html`을 브라우저로 열면 바로 돼요.

| 파일 | 하는 일 |
|---|---|
| `js/words.js` | 단어 130개(기본 동사 30개 포함)와 예문 |
| `js/kana.js` | 히라가나·가타카나, 유래한 한자, 헷갈리는 점 |
| `js/core.js` | 날짜, 저장, 복습 간격, 퀴즈 만들기 |
| `js/strokes.js` | 글자의 획 자료 (KanjiVG) |
| `js/ink.js` | 손으로 쓴 글자 알아보기 |
| `js/vendor/rough-notation.js` | 손으로 그린 동그라미와 밑줄 (Rough Notation, MIT) |
| `js/app.js` | 화면 |
| `css/style.css` | 모양 |
| `audio/` | 단어(`w01`…)와 예문(`e01`…), 한 글자(`k001`…) 음성 |
| `tools/`, `.github/workflows/audio.yml` | 음성 파일 만들기 |

기록은 브라우저의 `localStorage`에만 저장하고 서버로 보내지 않아요. 글꼴은 Google Fonts에서 불러와요.

## 알아 둘 점

획 자료 `js/strokes.js`는 [KanjiVG](https://kanjivg.tagaini.net)(© Ulrich Apel)에서 필요한 글자만 골라 만들었고, 원본과 같은 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)을 따라요.

음성은 [VOICEVOX Nemo](https://voicevox.hiroshiba.jp/nemo/)로 만들어요. (음성: VOICEVOX Nemo) 파일이 없으면 기기의 일본어 음성으로 읽어요.

단어와 예문은 AI 도구의 도움으로 썼고, 아직 일본어 원어민의 검수를 받지 않았어요.
