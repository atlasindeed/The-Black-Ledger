import json,sys,pathlib,matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.ticker import FuncFormatter,PercentFormatter
old=[json.loads(x) for x in pathlib.Path(sys.argv[1]).read_text().splitlines()];new=[json.loads(x) for x in pathlib.Path(sys.argv[2]).read_text().splitlines()]
n=new[-1]['year'];assert new[0]['seed']==old[0]['seed']==1853;assert [x['year'] for x in new]==list(range(n+1));assert all(x['money']==6033006 for x in new+old)
old=[r for r in old if r['year']<=n];pin=new[0]['pin'][:7]
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':10,'axes.facecolor':'#f8f4e9','figure.facecolor':'#f8f4e9','axes.spines.top':False,'axes.spines.right':False,'axes.edgecolor':'#b8a991','axes.labelcolor':'#3c403a','xtick.color':'#544e43','ytick.color':'#544e43','text.color':'#242d2b','legend.frameon':False})
fig,ax=plt.subplots(2,2,figsize=(15,9));fig.subplots_adjust(top=.755,bottom=.11,left=.075,right=.96,hspace=.43,wspace=.31)
ink='#263f46';gold='#b27637';green='#476d60';burg='#8e4545';gray='#a29a88'
fig.text(.075,.94,'BLACKWATER / LONG-HORIZON COMPARISON',fontsize=12,weight='bold',color=gold);fig.text(.075,.89,f'{n} years, two recorded city histories',fontsize=27,weight='bold',family='DejaVu Serif');fig.text(.075,.855,f'Seed 1853 · older pin 62bfd0f · current pin {pin} · every weekly ledger 6,033,006d',fontsize=11,color='#525c56')
def title(a,t,sub):a.set_title(t,loc='left',fontsize=15,weight='bold',pad=19);a.text(0,1.02,sub,transform=a.transAxes,fontsize=9,color='#636659');a.grid(axis='y',alpha=.17,color='#a39b85');a.set_xlim(0,max(1,n));a.set_xlabel('Simulated years',fontsize=9)
def line(a,rows,k,label,col,ls='-',scale=1):a.plot([r['year'] for r in rows],[r[k]/scale for r in rows],label=label,color=col,lw=2.2,ls=ls)
a=ax[0,0];title(a,'01 | Town and regional capital','Balances, not total city wealth')
for rows,ls,tag in [(old,'--','older'),(new,'-','current')]:
 line(a,rows,'town',f'Town ({tag})',ink,ls,1e6);line(a,rows,'region',f'Region ({tag})',burg,ls,1e6)
a.set_ylabel('Million pence');a.legend(loc='best',fontsize=9)
a=ax[0,1];title(a,'02 | Hunger and reopenings','Annual named hunger; cumulative business events')
line(a,old,'hungry','Hungry (older)',burg,'--');line(a,new,'hungry','Hungry (current)',burg);a.set_ylabel('Named hungry residents');a.legend(loc='upper left',fontsize=9)
b=a.twinx();line(b,old,'reopens','Reopens (older)',ink,'--');line(b,new,'reopens','Reopens (current)',ink);b.set_ylabel('Cumulative reopenings',color=ink);b.tick_params(axis='y',colors=ink);b.legend(loc='lower right',fontsize=9)
a=ax[1,0];title(a,'03 | Actual earned bakery receipts','Current runtime only, two distinct recorded categories')
line(a,new,'bakeryHouseholdReceipts','Household bread receipts',green,scale=1000);line(a,new,'bakeryGenericSales','Generic bakery sales',gray,scale=1000);a.set_ylabel('Thousand cumulative pence');a.legend(loc='best',fontsize=9)
a=ax[1,1];title(a,'04 | Independent wage bargaining','Current full-world actual decisions, not promised raises')
for field,label,col in [('transitRequests','Requests',ink),('transitApprovals','Approved',green),('transitRefusals','Refused',burg)]:line(a,new,field,label,col)
a.set_ylabel('Cumulative recorded decisions');a.legend(loc='best',fontsize=9)
fig.text(.075,.035,'Multiple engine changes separate the pins. This is a descriptive same-seed comparison, not a causal estimate of any individual patch.',fontsize=10,color='#525c56')
fig.savefig(sys.argv[3],dpi=150,facecolor=fig.get_facecolor())
