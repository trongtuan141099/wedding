"""Configured pickup radio choices, validation, card isolation and historical RSVP preservation."""
import copy, http.cookiejar, json, os, pathlib, re, secrets, sys, urllib.error, urllib.request
BASE=sys.argv[1];ROOT=pathlib.Path(__file__).resolve().parents[1]
DATA=pathlib.Path(os.environ['WEDDING_TEST_DATA_DIR']).resolve()
assert DATA.is_relative_to((ROOT/'tests').resolve())
state=DATA/'state.php';previous=state.read_bytes() if state.exists() else None
client=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
html=client.open(BASE+'/admin.php').read().decode();token=re.search(r'name="csrf-token" content="([^"]+)"',html).group(1)
def call(action,data=None,card='main',extra=''):
    request=urllib.request.Request(BASE+'/api.php?action='+action+'&card='+card+extra,data=None if data is None else json.dumps(data).encode(),headers={'Content-Type':'application/json','X-CSRF-Token':token})
    try:
        with client.open(request) as response:return response.status,json.load(response)
    except urllib.error.HTTPError as error:return error.code,json.load(error)
def points(locations):
    _,settings=call('config');settings['config']['rsvp']['pickupPoints']=locations
    return call('save',{'config':settings['config'],'revision':settings['revision']})
try:
    _,original=call('config');_,history=call('guests')
    ride={'name':'Pickup selection test','attending':True,'count':1,'transport':True,'pickupAddress':'Old pickup point','pickupCount':2,'phone':'0912345678'}
    assert points(['Old pickup point'])[0]==200
    assert call('rsvp',ride)[0]==200
    _,with_old=call('guests');old=next(row for row in with_old['responses'] if row['name']==ride['name'])
    locations=['Điểm A — Cổng nhà văn hóa','Điểm B — Bến xe']
    assert points(locations)[0]==200
    _,after=call('guests');assert old in after['responses'], 'Historical pickup address was altered'
    assert all(row in after['responses'] for row in history['responses'])
    assert after['wishes']==history['wishes']
    _,settings=call('config');assert settings['config']['rsvp']['pickupPoints']==locations
    assert call('config',extra='&lang=jp')[1]['config']['rsvp']['pickupPoints']==locations
    for invalid in ['', 'Arbitrary typed address', 'Old pickup point', ['Điểm A — Cổng nhà văn hóa'], {'point':locations[0]}]:
        assert call('rsvp',{**ride,'pickupAddress':invalid})[0]==422
    assert call('rsvp',{**ride,'pickupAddress':locations[1]})[0]==200
    for invalid in [[''],['Repeated','Repeated'],['A']*41,[{'label':'Unsupported'}]]:
        candidate=copy.deepcopy(settings['config']);candidate['rsvp']['pickupPoints']=invalid
        assert call('validate',{'config':candidate})[0]==422
    _,other=call('card-create',{'title':'Other pickup list','slug':'pickup-list-'+secrets.token_hex(4),'template':'ivory'})
    assert call('rsvp',{**ride,'pickupAddress':locations[0]},card=other['id'])[0]==422
    assert points([])[0]==200
    assert call('rsvp',{**ride,'pickupAddress':locations[0]})[0]==422
    assert call('rsvp',{**ride,'transport':False,'pickupAddress':''})[0]==200
    _,final=call('guests');assert old in final['responses']
    print('PASS: configured pickup choices, spoof/multiple/stale rejection, no-points handling, per-card lists, Japanese preservation and historical data retained.')
finally:
    if previous is None:state.unlink(missing_ok=True)
    else:state.write_bytes(previous)
