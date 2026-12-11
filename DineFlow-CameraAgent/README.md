# DineFlow Camera Agent (AI)

Restaurant ke PC par chalne wala program. Ye CCTV aur mobile cameras ko DineFlow se jorta hai, AI se har banda track karta hai (skeleton + ID), aur kuch hone par video clip record karke admin panel par bhejta hai.

## Kya detect hota hai
| Event | Kaise | Admin panel par |
|---|---|---|
| **Aggression / jhagra** | Haath/paon ki tezi, doosre bande ki taraf zor se harkat, do log qareeb — score (raw + EMA) | Red "AGGRESSION ALERT" + 8s pehle se baad tak ki video |
| **Haath utha kar bulana** | Haath sar se upar, 1.5 sec | "Customer ne bulaya" + clip |
| **Girna** | Khara banda 2 sec mein leta hua | High alert + clip |

Har alert sirf **review ke liye indication** hai. Owner/manager video dekh kar "Confirm" ya "False alarm" karta hai.

## Setup (Windows)
1. Python 3.10+ install karein ("Add to PATH" tick).
2. `install_windows.bat` chalayein (pehli dafa, internet chahiye).
3. Restaurant panel → **Camera Monitoring (AI)** → **Agent key banayein** → key copy.
   (Ye page tab hi dikhta hai jab Super Admin ne us restaurant ke liye **Camera Monitoring** feature on kiya ho.)
4. `config.json` mein `api_url` (backend) aur `agent_key` likhein.
5. `start_agent.bat` chalayein. Panel par "Connected" aa jayega.
6. Panel se cameras add karein — agent 1 minute ke andar khud utha leta hai.

## Camera kaise jorein
| Camera | Panel mein type | URL misal |
|---|---|---|
| Hikvision CCTV / NVR | CCTV (RTSP) | `rtsp://admin:PASS@192.168.1.64:554/Streaming/Channels/102` |
| Dahua CCTV / DVR | CCTV (RTSP) | `rtsp://admin:PASS@192.168.1.108:554/cam/realmonitor?channel=1&subtype=1` |
| Android phone (IP Webcam app) | IP camera app / HTTP | `http://192.168.1.30:8080/video` |
| Koi bhi phone (bina app) | Mobile phone (browser) | Panel ka **Phone link / QR** phone par kholein → "Camera shuru karein" |
| USB webcam | USB webcam | `0` |
| Testing video | Video file | `C:\DineFlow\test.mp4` |

Tips: CCTV ka **sub-stream** (102 / subtype=1) use karein — kam bandwidth, AI ke liye kaafi. Agent PC aur cameras ek hi network (router) par hon.

## Live dekhna
- Panel par har camera ka live AI preview (2 fps) internet par bhi.
- Same Wi-Fi par full speed: `http://AGENT-PC-IP:8765/stream/CAMERA_ID` (panel ka "Full live (LAN)" button).

## Demo / testing (bina backend)
```
python -m dineflow_agent.agent --demo video.mp4 --show
```
Annotated video `video_annotated.mp4` aur clips `data/clips` mein ban jati hain. Apni restaurant ki video par chala kar `thresholds` tune karein.

## Tests
```
python tests/test_analyzer.py
```

## Performance
- `yolo11n-pose` CPU (i5) par ~10–15 fps ek camera. Zyada cameras ke liye `process_fps` 6–8 rakhein ya NVIDIA GPU (`"device": "0"`).
- Internet band ho to clips `data/outbox` mein jama rehti hain aur baad mein khud upload ho jati hain.
