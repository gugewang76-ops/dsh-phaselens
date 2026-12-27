"""Extract only fixed numeric inference parameters from pinned local research distributions."""
import hashlib,json,sys,gzip,struct,os,shutil,math
from pathlib import Path
from reference import BASE,D
out=D/'numeric'
out.mkdir(exist_ok=True)
AA='ACDEFGHIKLMNPQRSTVWY'
def check(path,wanted):
    actual=hashlib.sha256(path.read_bytes()).hexdigest()
    if wanted!=actual: raise ValueError(f'Unexpected upstream file: {path.name}, {actual}')
def save(k,b):
    assert isinstance(b,bytes)
    (out/(k+'.gz')).write_bytes(gzip.compress(b,compresslevel=9,mtime=0))
    print(k,len(b),(out/(k+'.gz')).stat().st_size,hashlib.sha256(b).hexdigest())
def export_meta():
    import torch,numpy as np
    base=BASE/'vendor/metapredict-3.1.1'
    shutil.copyfile(base/'LICENSE',out/'LICENSE.metapredict')
    for name,h,filename,expected in [
        ('v3',52,'epoch099_val_loss1107.08.ckpt','3209c42d91a77dc5828618c7835ebc5dd912f56d43d0111d3c3c36138d9739a8'),
        ('v2',10,'metameta_2_7_22_nl2_hs20_b32_V3.pt','32de116ad8e2edefc3abf96ea3495e90527323c6108db91dd7866391b77341bd')]:
        source=base/'metapredict/backend/networks'/filename
        check(source,expected)
        obj=torch.load(source,map_location='cpu',weights_only=True)
        d=obj.get('state_dict',obj)
        buf=bytearray()
        def add(key,shape,transpose=False):
            val=d.pop(key).numpy()
            assert val.dtype==np.float32 and val.shape==shape and np.isfinite(val).all()
            if transpose: val=val.T
            buf.extend(val.astype('<f4').tobytes(order='C'))
        for j in [0,1]:
            for suffix in ['', '_reverse']:
                s='_l'+str(j)+suffix
                add('lstm.weight_ih'+s,(4*h,20 if not j else h*2),True)
                add('lstm.weight_hh'+s,(4*h,h),True)
                add('lstm.bias_ih'+s,(4*h,))
                add('lstm.bias_hh'+s,(4*h,))
        if name=='v3':
            add('layer_norm.weight',(h*2,))
            add('layer_norm.bias',(h*2,))
        prefix='linear_layers.0' if name=='v3' else 'fc'
        add(prefix+'.weight',(1,h*2))
        add(prefix+'.bias',(1,))
        assert not d, list(d)
        save(name+'.f32',bytes(buf))
def export_cat():
    import numpy as np,joblib
    base=BASE/'vendor/cat'
    sys.path.insert(0,str(base))
    from compute_profiles_and_predictions import correct_order_columns
    shutil.copyfile(base/'LICENSE',out/'LICENSE.catGRANULE')
    shutil.copyfile(BASE/'vendor/psap/LICENSE',out/'LICENSE.PSAP')
    file=base/'src/TRAINED_MODELS/ONLY_PHYSCHEM/RandomForest/gridsearchCV_Object.pkl'
    check(file,'96bda84957d823780b6ffd505fb825aa0550bb61b99c496fbb6d9b70c2a9f7eb')
    pipe=joblib.load(file).best_estimator_
    assert list(pipe.named_steps)==['scaling','selector','classifier']
    scale,select,rf=pipe
    assert list(rf.classes_)==[0,1]
    assert scale.with_mean and scale.with_std
    subset=select.get_support(indices=True)
    assert len(subset)==25
    matrix=[]
    for feature in correct_order_columns[:82]:
        row=json.loads((base/'ChemicalPhysicalScales_Py_dictionary'/(feature+'.json')).read_text())
        matrix.append([float(row[aa]) for aa in AA])
    matrix=np.array(matrix)
    # In this sequence branch, smth=1 for the per-residue calculation. Every amino
    # acid therefore has one model output before the paper's 21-position rescaling.
    aa_profile=pipe.predict_proba(matrix.T)[:,1].tolist()
    meta={'alphabet':AA,'names':correct_order_columns[subset].tolist(),'values':matrix[subset].tolist(),
          'mean':scale.mean_[subset].tolist(),'scale':scale.scale_[subset].tolist(),
          'profile':aa_profile,'forest':[]}
    features=bytearray()
    jumps=bytearray()
    thresholds=bytearray()
    for estimator in rf.estimators_:
        tree=estimator.tree_
        assert tree.node_count<65535
        meta['forest'].append(len(features))
        for i in range(tree.node_count):
            l,r=int(tree.children_left[i]),int(tree.children_right[i])
            if l==-1:
                a,b=tree.value[i,0,:]
                assert r==-1 and a*b==0 and a+b>0
                features.append(254 if a>0 else 255)
                jumps.extend(b'\0\0')
                thresholds.extend(bytes(8))
            else:
                assert 0<=tree.feature[i]<len(subset) and i+1==l and r>l
                features.append(int(tree.feature[i]))
                jumps.extend(struct.pack('<H',r-i))
                thresholds.extend(struct.pack('<d',float(tree.threshold[i])))
    meta['nodes']=len(features)
    save('cat.json',json.dumps(meta,ensure_ascii=False,allow_nan=False,separators=(',',':')).encode())
    save('cat.bin',bytes(thresholds+jumps+features))
if __name__=='__main__':
    {'cat':export_cat,'meta':export_meta}[sys.argv[1]]()
