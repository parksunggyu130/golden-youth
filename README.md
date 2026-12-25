# 골든 유스 (정식 앱)

축구 유스 아카데미 육성 게임. 패키지 `com.sgpworld.goldenyouth`.
기획서와 체험판은 `C:\sgpworld\축구유스`에 있다.

## 구조

- Vite + Preact + TypeScript, Capacitor 9로 안드로이드 앱을 만든다.
- `src/game/` 게임 데이터와 상태 (`store.ts`가 전체 상태)
- `src/storage/save.ts` 게임 진행 저장 (Capacitor Preferences)
- `src/storage/photos.ts` 선수 사진 저장 (앱 전용 폴더 `files/photos`)
- `src/screens/`, `src/ui/` 화면과 부품

## 선수 사진 원칙 (바꾸지 말 것)

1. 사진은 `files/photos`에만 저장한다. 게임 저장 데이터, localStorage, 서버에는 절대 넣지 않는다.
2. 사진을 네트워크로 보내는 코드를 만들지 않는다.
3. `android/app/src/main/res/xml/backup_rules.xml`과 `data_extraction_rules.xml`이 사진 폴더와 웹뷰 저장소를 구글 백업과 기기 이전에서 뺀다. 매니페스트에서 이 두 파일을 가리킨다.
4. 사진은 웹뷰 파일 선택기로 받는다. 저장소나 카메라 권한을 요청하지 않는다.
5. 설정 화면에 "사진 전체 삭제"를 둔다.

## 명령

```
npm run build          # 웹 빌드 (타입 검사 포함)
npx cap sync android   # 안드로이드로 복사
cd android && gradlew.bat assembleDebug   # 테스트용 APK
```

경로에 한글이 있으면 안드로이드 빌드가 실패할 수 있어 영문 경로에 둔다.
