/* ===== js/config.js =====
   바꿀 일이 있는 값만 모았다. 이 파일은 GitHub Pages 에 그대로 공개되므로
   비밀키나 PIN 은 절대 넣지 않는다. 그런 값은 전부 Apps Script 쪽에 있다. */
const CONFIG = {
  // Apps Script 웹 앱 주소. 카톡봇도 같은 주소를 쓴다.
  // 서버를 고칠 때는 [배포 관리 > 연필 > 새 버전] 으로만 배포한다. [새 배포] 는 주소가 바뀐다
  API: 'https://script.google.com/macros/s/AKfycbzhCy5M8_IpwhJO2EUzrc74FEewXiSgyewm7B0IegufBODEvOWzalijZSvT75dZ-QSh/exec',

  // 판을 올릴 때 index.html 의 ?v= 와 함께 바꾼다
  APP_VERSION: '4.0.3',

  // 기록이 시작된 날. 이보다 앞선 날짜는 다루지 않는다
  FIRST_DAY: '2023-01-01',

  // 페이스 색을 가르는 기준. 가야 할 만큼의 85% 이상이면 노란불, 그 아래는 빨간불
  PACE_AMBER: 0.85,

  // 지금은 함께하지 않아 시트 열이 없는 사람의 기록 수(1월부터 12월).
  // 그 해 그룹 합계에만 더하고 이름은 어디에도 나오지 않는다
  FORMER: {
    2023: [0, 0, 6, 16, 19, 13, 8, 14, 15, 20, 22, 16],
    2024: [17, 13, 16, 12, 0, 0, 0, 0, 0, 0, 0, 0],
  },

  // 연말 결산과 새해 목표를 앞으로 꺼내 보여 줄 기간 (월*100+일)
  WRAP_FROM: 1215,
  WRAP_TO: 131,
};
