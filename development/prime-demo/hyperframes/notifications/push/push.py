# Sends the four pushes: push.py <seconds between> [emoji|plain] [count]
import json,subprocess,sys,time
U='DCF5C882-5C58-41D0-BD54-CE0176ED7557'
E=len(sys.argv)>2 and sys.argv[2]=='emoji'
n=int(sys.argv[3]) if len(sys.argv)>3 else 5
e=lambda x:(x+' ') if E else ''
M=[("Received 0.05 BTC",e('🐷')+"Savings / Long-term · Bitcoin"),
("Swapped 400 USDC for 0.25 ETH",e('⚡')+"Trading / Swaps · Base"),
("Bridge: 1,000 USDT",e('🌱')+"DeFi / Farming · BNB Chain"),
("Sent 1,200 USDC",e('💼')+"Business / Payroll · Arbitrum")]
for t,b in M[:n]:
    subprocess.run(['xcrun','simctl','push',U,'so.onekey.primedemo.push','-'],input=json.dumps({"aps":{"alert":{"title":t,"body":b},"sound":"default","thread-id":t}},ensure_ascii=False).encode(),stdout=subprocess.DEVNULL); time.sleep(float(sys.argv[1]))
