import records from '../../data/roles.json' with {type:'json'}
// Original category codes refer to the PPMC-lab compilation, not new live hits.
export const originByCode={D1:'PhaSePro',D2:'PhaSepDB',D3:'LLPSDB',D4:'CD-CODE',D5:'DrLLPS',C1:'CD-CODE',C2:'DrLLPS'}
export const originNames=[...new Set(Object.values(originByCode))]
export const originLabel=code=>originByCode[code]+' · '+(code.startsWith('D')?'驱动':'客户')
export function roleIndex(byId){
  const byAccession=new Map(),rows=[]
  for(const [id,gene,n,role,labels] of records){
    const local=byId.get(id)
    if(local&&(local.role!==role||(local.match===1&&local.n!==n)))throw Error('LLPS 索引和本地条目版本不同。')
    const row=local||{referenceOnly:true,id,gene,n,role,match:0,version:null,names:[gene.toUpperCase()],entry:'',title:'PPMC-lab · LLPS Datasets',tax:0,usable:false,go:[],sites:[],lower:''}
    row.sourceLabels=labels
    row.roleLength=n
    byAccession.set(id,row)
    rows.push(row)
  }
  return {byAccession,rows}
}
export function roleEvidence(record){
 if(!record?.role)return null
 return {dataset:'PPMC-lab 94728fa',role:record.role,snapshotLength:record.roleLength,match:record.referenceOnly?'id_only':record.match===1?'exact':'sequence_changed',
  labels:record.sourceLabels?.map(code=>({code,source:originByCode[code],category:code.startsWith('D')?'driver':'client'}))||[]}
}
