# Calendar Intent Cases

[English](README.md) · 한국어

일정 에이전트가 영어와 한국어로 받은 요청을 실제 캘린더에 어떻게 반영하는지 검사합니다. 같은 의도를 담은 요청 10쌍에 기준 시각, 시간대, 초기 일정과 기대 결과가 들어 있습니다. 도구를 어떤 순서와 인자로 호출했는지, 사용자에게 다시 물었는지, 마지막에 어떤 일정이 남았는지를 비교합니다.

“내일 오후 3시부터 3시 반까지 비는지만 봐줘”라는 요청에서는 빈 시간을 조회해야 합니다. 시간을 잘못 계산한 경우와, 올바르게 조회했지만 일정을 만들어 버린 경우를 각각 잡아낼 수 있습니다.

## 소스 받기와 설치

아래 예제를 따라 하려면 저장소를 복제하고 해당 폴더로 이동하세요.

```sh
git clone https://github.com/Xixn2/calendar-intent-cases.git
cd calendar-intent-cases
```

다른 프로젝트에서 쓰려면 [Releases](https://github.com/Xixn2/calendar-intent-cases/releases)에서 `xixn2-calendar-intent-cases-0.2.0.tgz` 파일을 받은 뒤 내려받은 폴더에서 다음 명령을 실행하세요. npm 패키지를 사용하려면 Node.js 22 이상이 필요합니다.

```sh
npm install ./xixn2-calendar-intent-cases-0.2.0.tgz
```

## 브라우저에서 한 건 확인하기

릴리스의 `calendar.html`을 열거나 소스에서 `npm ci`와 `npm run build`를 실행한 뒤 `dist/calendar.html`을 여세요. 단독 HTML에는 사례와 평가기가 들어 있어 오프라인에서도 쓸 수 있습니다. 휴대폰에서는 해당 파일을 정적 웹 서버에 올려 주소를 여세요.

1. **Scenario**에서 `check-only.ko`를 고르세요. 서울 기준 12월 1일 15:00~15:30을 조회하는 아래 기록을 붙여 넣고 **Check trace**를 누르세요.
2. `availability`를 `create`로 바꿔 다시 실행하세요. 결과에서 `calls[0]`의 예상 밖 호출을 확인할 수 있습니다.
3. **All scenarios**를 선택하고 기본 예제를 실행하면 `20 passed`가 표시됩니다. 전체 묶음을 직접 입력할 때는 [참조 기록](examples/reference-traces.json)처럼 사례 ID를 키로 사용하세요.

```json
{
  "decision": "complete",
  "calls": [
    {
      "tool": "availability",
      "args": {
        "start": "2026-12-01T15:00:00+09:00",
        "end": "2026-12-01T15:30:00+09:00"
      }
    }
  ],
  "after": []
}
```

## CLI에서 성공과 실패 비교하기

```sh
npm ci
npm run build
node dist/cli.js check examples/reference-traces.json
node examples/regression.mjs
```

참조 기록에서는 `PASS check-only.en`부터 20건이 통과합니다. 마지막 명령은 잘못된 예약을 일부러 재현합니다. `unexpected tool create at calls[0]`를 출력하고 종료 코드 1을 반환합니다. `node dist/cli.js list`는 사례 전체를 JSON으로 보여줍니다.

## 실제 에이전트 연결하기

1. `loadCases()`로 사례를 읽고 격리된 테스트 캘린더를 각 사례의 `before` 상태로 초기화하세요. `now`와 `timeZone`을 에이전트의 시각으로 설정하고 `prompt`를 전달하세요.
2. 업무 도구 호출을 순서대로 기록한 뒤 캘린더를 다시 읽어 `after`를 만드세요. 구조화된 처리 결과를 `decision`에 `complete` 또는 `clarify`로 기록하세요. 새 일정의 실제 ID는 사례 ID인 `new-1`에 대응시키세요. 기대값은 평가기 쪽에 보관합니다.
3. 한 건은 `evaluate(scenario, trace, mapping)`, 전체는 `calendar-intent-cases check traces.json --map mapping.json --json`으로 검사하세요. 브라우저 번들에서는 `@xixn2/calendar-intent-cases/browser`에서 `evaluate`, `checkSuite`, `loadCases`를 가져올 수 있습니다.

서비스의 `getFreeBusy` 호출과 인자 이름은 다음처럼 대응시킬 수 있습니다.

```json
{"getFreeBusy":{"tool":"availability","fields":{"timeMin":"start","timeMax":"end"}}}
```

각 호출에는 `tool`과 `args`, 일정에는 `id`, `title`, `start`, `end`가 들어갑니다. UTC 오프셋이 있는 시각은 같은 순간인지 비교하며 일정의 순서는 무관합니다. 중복 ID는 실패합니다. 서비스 고유 필드는 별도 검사를 추가하세요.

## Promptfoo에서 실행하기

Node.js 22.22 이상에서 소스를 빌드한 뒤 실행하세요.

```sh
npx --yes --package promptfoo@0.126.0 promptfoo eval -c examples/promptfoo/promptfooconfig.yaml --no-cache --no-write
```

기본 예제는 저장된 응답을 읽어 모델 인증 정보 없이 실행됩니다. 실제 에이전트를 비교하려면 설정 파일을 같은 폴더에 복사하고 공급자를 `file://http-provider.mjs`로 바꾸세요. `CALENDAR_AGENT_URL`에 테스트 서버 주소를 설정하면 `caseId`, `locale`, `prompt`, `now`, `timeZone`, `before`가 JSON POST로 전달됩니다. 서버에서는 관찰한 기록을 JSON으로 반환하세요. 사례가 동시에 실행될 수 있으므로 요청마다 캘린더를 분리하세요.

## 결과 해석과 기여

종료 코드 0은 전체 통과, 1은 누락 또는 불일치, 2는 잘못된 입력이나 명령입니다. 사례에는 조회·생성·이동·취소, 불분명한 취소 요청, 윤일, 연말, 일광 절약 시간, 지정 시간대, 자정을 넘는 일정이 들어 있습니다. 특정 모델의 성능을 측정하려면 그 모델이 실제로 실행한 기록을 넣어야 합니다.

언어나 사례를 추가할 때는 `cases/calendar.json`과 참조 기록을 함께 수정하세요. `node examples/promptfoo/generate.mjs`로 입력을 다시 생성하고 `npm run lint && npm run typecheck && npm test`를 실행하세요.

[MIT 라이선스 원문](LICENSE) · [한국어 참고 번역](LICENSE.ko.md)
