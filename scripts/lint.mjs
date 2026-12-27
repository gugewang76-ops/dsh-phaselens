import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const require=createRequire(resolve(process.env.LINT_HOME||'.','package.json'))
const {ESLint}=require('eslint'),react=require('eslint-plugin-react'),globals=require('globals')
const lint=new ESLint({overrideConfigFile:true,overrideConfig:{
 files:['**/*.{js,jsx,mjs}'],plugins:{react},
 languageOptions:{parserOptions:{ecmaFeatures:{jsx:true}},sourceType:'module',ecmaVersion:'latest',globals:{...globals.browser,...globals.node}},
 rules:{'react/jsx-no-undef':'error','react/jsx-uses-vars':'warn','react/jsx-uses-react':'warn','react/jsx-no-duplicate-props':'error',
 'no-undef':'error','no-unused-vars':['warn',{args:'none',caughtErrors:'none',ignoreRestSiblings:true}],'no-unreachable':'error','no-dupe-keys':'error','no-fallthrough':'error','no-constant-condition':'error','no-invalid-regexp':'error','no-sequences':'error','no-cond-assign':'error','no-unexpected-multiline':'error','no-loss-of-precision':'warn','no-unsafe-optional-chaining':'error','no-unsafe-finally':'error','no-sparse-arrays':'error','no-duplicate-case':'error','no-empty-pattern':'error'}
}})
const rep=await lint.lintFiles(['index.js','src/**/*.{js,jsx}','scripts/**/*.mjs','tests/*.mjs'].slice(0,process.argv.includes('--core')?3:4))
for(const file of rep)if(file.messages.length)console.log(file.filePath.split('/dsh-phaselens/').at(-1),file.messages.map(m=>[m.line,m.severity,m.message].join(' ')).join(', '))
console.log('static checks',rep.length,'files',rep.reduce((a,r)=>a+r.errorCount,0),'errors',rep.reduce((a,r)=>a+r.warningCount,0),'warnings')
if(rep.some(r=>r.errorCount))process.exitCode=1
