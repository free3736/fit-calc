# 핏계산소 (FitCalc)

기초대사량(BMR)·유지칼로리(TDEE)·목표 칼로리·탄단지·물 섭취량·단백질 섭취량·BMI·운동 칼로리 소모를 로그인·설치 없이 브라우저에서 계산하는 무료 도구 사이트입니다. 모든 계산은 브라우저 안에서만 실행되고 입력값은 서버로 전송·저장되지 않습니다.

- 라이브 사이트: https://free3736.github.io/fit-calc/
- 정적 HTML/CSS/JS 사이트(외부 의존성 없음), GitHub Pages로 배포
- 문의: free3736@gmail.com

## 구성

계산기 4종(메인 통합 + 서브 3종) · 가이드 6편 · 소개·개인정보처리방침

| 경로 | 내용 |
|---|---|
| `index.html` | 메인 계산기 — 기초대사량·유지칼로리·목표 칼로리·탄단지·물·주당 체중 변화 |
| `tools/protein-calc.html` | 단백질 섭취량 계산기(목표별 g/kg·한 끼 분량·음식 환산) |
| `tools/bmi-calc.html` | BMI 계산기(대한비만학회 아시아-태평양 기준·정상 체중 범위) |
| `tools/calorie-burn.html` | 운동 칼로리 소모 계산기(MET 14종) |
| `guides/bmr-tdee.html` | 기초대사량(BMR)·유지칼로리(TDEE) 원리와 Mifflin-St Jeor 공식 |
| `guides/protein-intake.html` | 하루 단백질 권장량 |
| `guides/protein-foods.html` | 단백질 많은 음식 함량표 |
| `guides/calorie-deficit.html` | 칼로리 적자·안전한 감량·정체기 대처 |
| `guides/bmi-korean-standard.html` | 한국인 BMI 기준과 허리둘레 |
| `guides/calorie-burn-met.html` | MET로 보는 운동별 칼로리 소모 |
| `about.html` · `privacy.html` | 소개·개인정보처리방침 |

모든 계산기·가이드에는 "참고용, 의학적 진단·치료가 아님" 고지와 전문가 상담 안내가 포함되어 있습니다.
