'use strict'
const long = require('long');
const protoChain = require('./protobuf/chain_pb')

function payCoin (args = {}) {
  const {
    from,to, amount,input,metadata
  } = args

  const payCoin = new protoChain.OperationPayCoin()
  payCoin.setDestAddress(to)
  if(amount !== 0 && amount !== "0") {
    payCoin.setAmount(long.fromValue(amount))
  }
  if(input){
    payCoin.setInput(input)
  }
  let operation = new protoChain.Operation()
  operation.setType(protoChain.Operation.Type.PAY_COIN)
  operation.setPayCoin(payCoin)
  if(metadata){
    operation.setMetadata(Uint8Array.from(Buffer.from(metadata, 'utf8')))
  }
  if(from){
    operation.setSourceAddress(from)
  }
  return operation
}

function payAsset (args = {}) {
  const {
    from,to, amount,assetCode,assetIssuer,input,metadata
  } = args
  const payAsset = new protoChain.OperationPayAsset()
  payAsset.setDestAddress(to)
  payAsset.setInput(input)
  if(assetCode){
    let asset = new protoChain.Asset();
    if(amount !== 0 && amount !== "0") {
      payAsset.setAmount(long.fromValue(amount))
    }
    let k = new protoChain.AssetKey();
    k.setCode(assetCode);
    k.setIssuer(assetIssuer);
    asset.setKey(k)
    payAsset.setAsset(asset)
  }
  let operation = new protoChain.Operation()
  operation.setType(protoChain.Operation.Type.PAY_ASSET)
  operation.setPayAsset(payAsset)
  if(from){
    operation.setSourceAddress(from)
  }
  if(metadata){
    operation.setMetadata(Uint8Array.from(Buffer.from(metadata, 'utf8')))
  }
  return operation
}

function issueAsset (args = {}) {
  const {
    amount,assetCode,metadata
  } = args

  const issueAsset = new protoChain.OperationIssueAsset();
  issueAsset.setCode(assetCode)
  issueAsset.setAmount(long.fromValue(amount))
  let operation = new protoChain.Operation()
  operation.setType(protoChain.Operation.Type.ISSUE_ASSET)
  operation.setIssueAsset(issueAsset)
  if(metadata){
    operation.setMetadata(Uint8Array.from(Buffer.from(metadata, 'utf8')))
  }
  return operation
}

function activateAccount (args = {}) {
  const {
    to, initBalance
  } = args

  const defaultTxThreshold = 1
  const defaultMasterWeight = 1

  const threshold = new protoChain.AccountThreshold()
  threshold.setTxThreshold(defaultTxThreshold)

  const privilege = new protoChain.AccountPrivilege()
  privilege.setThresholds(threshold)
  privilege.setMasterWeight(defaultMasterWeight)

  const createAccount = new protoChain.OperationCreateAccount()
  createAccount.setDestAddress(to)
  createAccount.setInitBalance(long.fromValue(initBalance))
  createAccount.setPriv(privilege)

  const operation = new protoChain.Operation()
  operation.setType(protoChain.Operation.Type.CREATE_ACCOUNT)
  operation.setCreateAccount(createAccount)
  return operation
}

function setMetadata (args = {}) {
  const {
    key,value,version
  } = args

  const setMetadata = new protoChain.OperationSetMetadata();
  setMetadata.setKey(key)
  setMetadata.setValue(value)
  setMetadata.setVersion(version)
  let operation = new protoChain.Operation()
  operation.setType(protoChain.Operation.Type.SET_METADATA)
  operation.setSetMetadata(setMetadata);
  return operation
}

function createContract (args = {}) {
  const {
    initBalance, payload, sourceAddress, initInput
  } = args;

  const defaultTxThreshold = 1
  const defaultMasterWeight = 0

  const threshold = new protoChain.AccountThreshold()
  threshold.setTxThreshold(defaultTxThreshold)

  const privilege = new protoChain.AccountPrivilege()
  privilege.setThresholds(threshold)
  privilege.setMasterWeight(defaultMasterWeight)

  const contractMsg = new protoChain.Contract()
  contractMsg.setPayload(payload)

  const createAccount = new protoChain.OperationCreateAccount()
  if(initBalance !== 0 && initBalance !== "0") {
    createAccount.setInitBalance(long.fromValue(initBalance))
  }
  createAccount.setPriv(privilege)
  createAccount.setContract(contractMsg)
  if(initInput){
    createAccount.setInitInput(initInput)
  }

  const operation = new protoChain.Operation()
  operation.setType(protoChain.Operation.Type.CREATE_ACCOUNT)
  operation.setCreateAccount(createAccount)
  if(sourceAddress){
    operation.setSourceAddress(sourceAddress)
  }
  return operation
}

module.exports = {
  payCoin,
  payAsset,
  issueAsset,
  activateAccount,
  setMetadata,
  createContract
}
