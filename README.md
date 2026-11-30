# day

개인용 급식·시간표 PWA와 Scriptable 위젯. 상시 백엔드/서버리스 함수 없이 GitHub Pages가 정적 파일만 제공한다. GitHub Actions에서만 Node.js와 API 수집기를 실행한다.

## GitHub Pages 배포

1. 새 저장소에 이 프로젝트의 내용(숨김 `.github/` 포함)을 올린다. 기본 브랜치는 `main`을 전제로 한다. 다르면 `.github/workflows/pages.yml`의 push 브랜치를 변경한다.
2. Settings → Secrets and variables → Actions → New repository secret에서 `NEIS_API_KEY`를 등록한다. [나이스 교육정보 개방 포털](https://open.neis.go.kr/)에서 인증키를 발급받는다.
3. Settings → Pages → Build and deployment → Source를 **GitHub Actions**로 지정한다.
4. Actions → Update school data and publish → Run workflow. 완료 후 Pages URL에서 접속한다.

기본 학급은 1학년 7반이다. `config.json`의 `grade`, `class`를 수정하면 다음 빌드부터 변경된다. 정적 서비스 특성상 기기별 학급 변경은 지원하지 않는다. 기본 수집 범위는 오늘 기준 지난 7일~다음 14일이다. 나이스 학교 코드 N10 / 8140246. 컴시간 학교 코드는 이름과 지역으로 검색하며 실패 시 확인한 코드만 Actions 변수 `COMCIGAN_CODE`에 지정한다.

평일 한국시간 07:17~18:47에 30분 간격, 매일 05:13에 갱신을 요청한다. GitHub Actions는 지연/누락될 수 있고 공개 저장소가 60일 동안 활동하지 않으면 예약 워크플로가 비활성화될 수 있다. 매월 1일 공개 저장소에서 워크플로 재활성화를 시도한다(비활성화 방지는 보장되지 않는다). 실제 수집 시각을 표시하며 3시간 이상 경과하면 경고한다. 새로고침은 이미 배포된 JSON을 다시 읽을 뿐 컴시간을 직접 호출하지 않는다. 수동 갱신은 Actions에서 실행한다. GitHub Pages는 공개 배포될 수 있으므로 데이터 공개 및 컴시간 자동 수집 허용 여부를 먼저 확인한다. 컴시간 교사명은 학생용 시간표의 원본 표기 그대로 정적 JSON에 포함한다(마스킹을 복원하지 않음). 공개 Pages에서는 해당 표기가 외부에 공개될 수 있다. 나이스 대체 시간표에는 교사명이 없다.

## PWA

HTTPS 배포 주소를 Safari에서 열고 공유 → 홈 화면에 추가. 상대 경로를 사용하므로 `https://계정.github.io/저장소/` 또는 사용자 지정 도메인에서 배포할 수 있다. 앱 셸은 서비스 워커로 캐싱하며 마지막 정상 JSON을 로컬 저장소에 저장한다. 데이터 없는 날짜와 조회 실패를 구분한다. 이전 저장본을 사용하면 안내한다.

## Scriptable

1. [Scriptable](https://scriptable.app/) 설치 후 웹앱 하단 위젯 및 설치에서 스크립트 복사, 또는 `site/SchoolDay.js`를 새 스크립트에 붙여넣는다.
2. 홈 화면에 Scriptable 위젯을 추가하고 해당 스크립트를 선택한다.
3. 웹앱 하단 위젯 및 설치 → 표시 방식 선택 → Parameter 복사 → 위젯 Parameter에 붙여넣는다. 예: `https://계정.github.io/day/|both`.
4. 모드는 `both` (둘 다/중식), `both-dinner` (둘 다/석식 전환), `meal` (급식/중식), `meal-dinner` (급식/석식 전환), `timetable` (시간표). 기본 날짜는 한국시간 오후 5시부터 다음 날로 전환된다. 석식 전환 모드는 당일 오후 1시부터 오후 5시 전까지 석식을 표시하고 오후 5시부터 다음 날 중식을 표시한다. 수동 날짜 조회는 유지된다. 표시 방식은 위젯 Parameter만 변경하며 웹앱은 시간표와 중식·석식을 함께 표시한다. 잠금화면은 축약형이다. iOS가 실제 위젯 갱신 시점을 결정한다(15분 후 갱신 요청). 애플워치 네이티브 앱은 미포함.

## 데이터와 한계

- `dist/data.json`: 학교명, 학급, 빌드 시각, 날짜별 급식/시간표/상태/출처/수집 시각. 미리 생성된 JSON 파일이며 API 서버가 아니다.
- 컴시간: 비공식 `parse-comcigan@1.7.0` 파서의 내부 loader로 이번 주 1주차 시간표를 가공. 원본 교시 번호를 유지한다. 학교의 실제 주차와 파서의 week=1 매핑은 운영 전에 검증해야 한다. 실패/빈 결과는 나이스로 대체. 다음 주 및 과거 주는 나이스만 조회한다. 비공식 파서 및 자동 수집 가능 여부는 변경될 수 있다. 파서는 HTTP 연결을 사용하므로 신뢰성에 한계가 있다.
- 나이스: `mealServiceDietInfo`, `hisTimetable` 범위 쿼리. 인증키는 수집 단계의 환경변수로만 전달하고 정적 파일에는 포함하지 않는다. 모든 소스가 실패하면 배포하지 않고 이전 배포본을 유지한다. 일부만 실패하면 해당 상태를 표시하고 기존 클라이언트에 정상 저장본이 있을 경우 그 저장본을 사용할 수 있다.
- 의존성 버전은 상위 패키지만 고정했다. 최초 설치 후 lockfile을 커밋하고 워크플로를 npm ci로 바꾸는 것을 권장한다. 패키지 설치 및 실제 API 접근은 개발 환경 네트워크 제한으로 테스트하지 못했다. 파서 1.7.0은 소스 저장소에서 확인했으나 npm 배포·설치는 확인하지 못했다. 설치되지 않아도 수집기가 실패 처리하고 나이스로 전환한다.


참고: [나이스 개발자 가이드](https://open.neis.go.kr/portal/guide/apiGuidePage.do), [컴시간 파서](https://github.com/Pro203S/parse-comcigan), [GitHub 예약 워크플로](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule), [Scriptable](https://docs.scriptable.app/listwidget/).
