function PlugInWalletSDK() {
  this.bewFn = new Object()
  var that = this
  var getNum = 10
  if(!window.bew){
    var tagTime = 0
    var getBew = setInterval(function(){
      tagTime ++
      if(window.bew){
        that.bewFn = bew
        clearInterval(getBew)
        tagTime = 0
        console.info('PlugInWalletSDK SDK loaded successfully');
      }
      if(tagTime > getNum){
        clearInterval(getBew)
        tagTime = 0
        throw new Error('Unable to load PlugInWalletSDK, please check network');
      }
    },1000)
  }else{
    this.bewFn = window.bew
  }
}

PlugInWalletSDK.prototype.init = function(){
  this.bewFn = window.bew
}

PlugInWalletSDK.prototype.connect = function(data){

  if(data.icon){
    if( Object.prototype.toString.call(data.icon) !== "[object String]" ){
      throw new Error('[PlugInWalletSDK] icon must be a string');
    }
  }
  if(data.message){
    if( Object.prototype.toString.call(data.message) !== "[object String]" ){
      throw new Error('[PlugInWalletSDK] message must be a string');
    }
  }else{
    throw new Error('[PlugInWalletSDK] {message} Can\'t be empty');
  }
  this.bewFn.connect(data)
}

PlugInWalletSDK.prototype.signTransaction= function(data){
  if(data.to){
    if( Object.prototype.toString.call(data.to) !== "[object String]" ){
      throw new Error('[PlugInWalletSDK]{to} must be a string');
    }
  }else{
    data.to = ''
    throw new Error("[PlugInWalletSDK]{to} Can\'t be empty");
  }

  if(data.from){
    if( Object.prototype.toString.call(data.from) !== "[object String]" ){
      throw new Error('[PlugInWalletSDK]{from} must be a string');
    }
  }else{
    data.from = ''
    throw new Error("[PlugInWalletSDK]{from} Can\'t be empty");
  }

  if(data.amount){

  }else{
    data.amount = 0
  }


  if(data.gasFee){
    if(!(/^[0-9]+(.[0-9]*)?$/.test(data.gasFee))){
      console.error("[PlugInWalletSDK]{gasFee} The parameter format is incorrect");
    }
  }else{
    data.gasFee = ''
    console.error("[PlugInWalletSDK]{gasFee} Can\'t be empty or 0");
  }

  if(data.nonce){

  }else{
    data.nonce = ''
    console.error("[PlugInWalletSDK]{gasFee} Can\'t be empty");
  }

  if(data.chainId){

  }else{
    data.chainId = ''
  }

  if(data.data){

  }else{
    data.data = {}
  }

  this.bewFn.transfer(data)
}

PlugInWalletSDK.prototype.on = function(topic, func){
  if(!topic){
    throw new Error("[PlugInWalletSDK]{topic} Can\'t be empty");
    return false
  }

  window.addEventListener('message', function (e) {
    if(e.data.type === topic){
      func(e.data)
    }
  });
}


module.exports = PlugInWalletSDK;


