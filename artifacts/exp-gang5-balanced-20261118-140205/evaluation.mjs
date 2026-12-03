var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/json5/lib/unicode.js
var require_unicode = __commonJS({
  "node_modules/json5/lib/unicode.js"(exports, module) {
    module.exports.Space_Separator = /[\u1680\u2000-\u200A\u202F\u205F\u3000]/;
    module.exports.ID_Start = /[\xAA\xB5\xBA\xC0-\xD6\xD8-\xF6\xF8-\u02C1\u02C6-\u02D1\u02E0-\u02E4\u02EC\u02EE\u0370-\u0374\u0376\u0377\u037A-\u037D\u037F\u0386\u0388-\u038A\u038C\u038E-\u03A1\u03A3-\u03F5\u03F7-\u0481\u048A-\u052F\u0531-\u0556\u0559\u0561-\u0587\u05D0-\u05EA\u05F0-\u05F2\u0620-\u064A\u066E\u066F\u0671-\u06D3\u06D5\u06E5\u06E6\u06EE\u06EF\u06FA-\u06FC\u06FF\u0710\u0712-\u072F\u074D-\u07A5\u07B1\u07CA-\u07EA\u07F4\u07F5\u07FA\u0800-\u0815\u081A\u0824\u0828\u0840-\u0858\u0860-\u086A\u08A0-\u08B4\u08B6-\u08BD\u0904-\u0939\u093D\u0950\u0958-\u0961\u0971-\u0980\u0985-\u098C\u098F\u0990\u0993-\u09A8\u09AA-\u09B0\u09B2\u09B6-\u09B9\u09BD\u09CE\u09DC\u09DD\u09DF-\u09E1\u09F0\u09F1\u09FC\u0A05-\u0A0A\u0A0F\u0A10\u0A13-\u0A28\u0A2A-\u0A30\u0A32\u0A33\u0A35\u0A36\u0A38\u0A39\u0A59-\u0A5C\u0A5E\u0A72-\u0A74\u0A85-\u0A8D\u0A8F-\u0A91\u0A93-\u0AA8\u0AAA-\u0AB0\u0AB2\u0AB3\u0AB5-\u0AB9\u0ABD\u0AD0\u0AE0\u0AE1\u0AF9\u0B05-\u0B0C\u0B0F\u0B10\u0B13-\u0B28\u0B2A-\u0B30\u0B32\u0B33\u0B35-\u0B39\u0B3D\u0B5C\u0B5D\u0B5F-\u0B61\u0B71\u0B83\u0B85-\u0B8A\u0B8E-\u0B90\u0B92-\u0B95\u0B99\u0B9A\u0B9C\u0B9E\u0B9F\u0BA3\u0BA4\u0BA8-\u0BAA\u0BAE-\u0BB9\u0BD0\u0C05-\u0C0C\u0C0E-\u0C10\u0C12-\u0C28\u0C2A-\u0C39\u0C3D\u0C58-\u0C5A\u0C60\u0C61\u0C80\u0C85-\u0C8C\u0C8E-\u0C90\u0C92-\u0CA8\u0CAA-\u0CB3\u0CB5-\u0CB9\u0CBD\u0CDE\u0CE0\u0CE1\u0CF1\u0CF2\u0D05-\u0D0C\u0D0E-\u0D10\u0D12-\u0D3A\u0D3D\u0D4E\u0D54-\u0D56\u0D5F-\u0D61\u0D7A-\u0D7F\u0D85-\u0D96\u0D9A-\u0DB1\u0DB3-\u0DBB\u0DBD\u0DC0-\u0DC6\u0E01-\u0E30\u0E32\u0E33\u0E40-\u0E46\u0E81\u0E82\u0E84\u0E87\u0E88\u0E8A\u0E8D\u0E94-\u0E97\u0E99-\u0E9F\u0EA1-\u0EA3\u0EA5\u0EA7\u0EAA\u0EAB\u0EAD-\u0EB0\u0EB2\u0EB3\u0EBD\u0EC0-\u0EC4\u0EC6\u0EDC-\u0EDF\u0F00\u0F40-\u0F47\u0F49-\u0F6C\u0F88-\u0F8C\u1000-\u102A\u103F\u1050-\u1055\u105A-\u105D\u1061\u1065\u1066\u106E-\u1070\u1075-\u1081\u108E\u10A0-\u10C5\u10C7\u10CD\u10D0-\u10FA\u10FC-\u1248\u124A-\u124D\u1250-\u1256\u1258\u125A-\u125D\u1260-\u1288\u128A-\u128D\u1290-\u12B0\u12B2-\u12B5\u12B8-\u12BE\u12C0\u12C2-\u12C5\u12C8-\u12D6\u12D8-\u1310\u1312-\u1315\u1318-\u135A\u1380-\u138F\u13A0-\u13F5\u13F8-\u13FD\u1401-\u166C\u166F-\u167F\u1681-\u169A\u16A0-\u16EA\u16EE-\u16F8\u1700-\u170C\u170E-\u1711\u1720-\u1731\u1740-\u1751\u1760-\u176C\u176E-\u1770\u1780-\u17B3\u17D7\u17DC\u1820-\u1877\u1880-\u1884\u1887-\u18A8\u18AA\u18B0-\u18F5\u1900-\u191E\u1950-\u196D\u1970-\u1974\u1980-\u19AB\u19B0-\u19C9\u1A00-\u1A16\u1A20-\u1A54\u1AA7\u1B05-\u1B33\u1B45-\u1B4B\u1B83-\u1BA0\u1BAE\u1BAF\u1BBA-\u1BE5\u1C00-\u1C23\u1C4D-\u1C4F\u1C5A-\u1C7D\u1C80-\u1C88\u1CE9-\u1CEC\u1CEE-\u1CF1\u1CF5\u1CF6\u1D00-\u1DBF\u1E00-\u1F15\u1F18-\u1F1D\u1F20-\u1F45\u1F48-\u1F4D\u1F50-\u1F57\u1F59\u1F5B\u1F5D\u1F5F-\u1F7D\u1F80-\u1FB4\u1FB6-\u1FBC\u1FBE\u1FC2-\u1FC4\u1FC6-\u1FCC\u1FD0-\u1FD3\u1FD6-\u1FDB\u1FE0-\u1FEC\u1FF2-\u1FF4\u1FF6-\u1FFC\u2071\u207F\u2090-\u209C\u2102\u2107\u210A-\u2113\u2115\u2119-\u211D\u2124\u2126\u2128\u212A-\u212D\u212F-\u2139\u213C-\u213F\u2145-\u2149\u214E\u2160-\u2188\u2C00-\u2C2E\u2C30-\u2C5E\u2C60-\u2CE4\u2CEB-\u2CEE\u2CF2\u2CF3\u2D00-\u2D25\u2D27\u2D2D\u2D30-\u2D67\u2D6F\u2D80-\u2D96\u2DA0-\u2DA6\u2DA8-\u2DAE\u2DB0-\u2DB6\u2DB8-\u2DBE\u2DC0-\u2DC6\u2DC8-\u2DCE\u2DD0-\u2DD6\u2DD8-\u2DDE\u2E2F\u3005-\u3007\u3021-\u3029\u3031-\u3035\u3038-\u303C\u3041-\u3096\u309D-\u309F\u30A1-\u30FA\u30FC-\u30FF\u3105-\u312E\u3131-\u318E\u31A0-\u31BA\u31F0-\u31FF\u3400-\u4DB5\u4E00-\u9FEA\uA000-\uA48C\uA4D0-\uA4FD\uA500-\uA60C\uA610-\uA61F\uA62A\uA62B\uA640-\uA66E\uA67F-\uA69D\uA6A0-\uA6EF\uA717-\uA71F\uA722-\uA788\uA78B-\uA7AE\uA7B0-\uA7B7\uA7F7-\uA801\uA803-\uA805\uA807-\uA80A\uA80C-\uA822\uA840-\uA873\uA882-\uA8B3\uA8F2-\uA8F7\uA8FB\uA8FD\uA90A-\uA925\uA930-\uA946\uA960-\uA97C\uA984-\uA9B2\uA9CF\uA9E0-\uA9E4\uA9E6-\uA9EF\uA9FA-\uA9FE\uAA00-\uAA28\uAA40-\uAA42\uAA44-\uAA4B\uAA60-\uAA76\uAA7A\uAA7E-\uAAAF\uAAB1\uAAB5\uAAB6\uAAB9-\uAABD\uAAC0\uAAC2\uAADB-\uAADD\uAAE0-\uAAEA\uAAF2-\uAAF4\uAB01-\uAB06\uAB09-\uAB0E\uAB11-\uAB16\uAB20-\uAB26\uAB28-\uAB2E\uAB30-\uAB5A\uAB5C-\uAB65\uAB70-\uABE2\uAC00-\uD7A3\uD7B0-\uD7C6\uD7CB-\uD7FB\uF900-\uFA6D\uFA70-\uFAD9\uFB00-\uFB06\uFB13-\uFB17\uFB1D\uFB1F-\uFB28\uFB2A-\uFB36\uFB38-\uFB3C\uFB3E\uFB40\uFB41\uFB43\uFB44\uFB46-\uFBB1\uFBD3-\uFD3D\uFD50-\uFD8F\uFD92-\uFDC7\uFDF0-\uFDFB\uFE70-\uFE74\uFE76-\uFEFC\uFF21-\uFF3A\uFF41-\uFF5A\uFF66-\uFFBE\uFFC2-\uFFC7\uFFCA-\uFFCF\uFFD2-\uFFD7\uFFDA-\uFFDC]|\uD800[\uDC00-\uDC0B\uDC0D-\uDC26\uDC28-\uDC3A\uDC3C\uDC3D\uDC3F-\uDC4D\uDC50-\uDC5D\uDC80-\uDCFA\uDD40-\uDD74\uDE80-\uDE9C\uDEA0-\uDED0\uDF00-\uDF1F\uDF2D-\uDF4A\uDF50-\uDF75\uDF80-\uDF9D\uDFA0-\uDFC3\uDFC8-\uDFCF\uDFD1-\uDFD5]|\uD801[\uDC00-\uDC9D\uDCB0-\uDCD3\uDCD8-\uDCFB\uDD00-\uDD27\uDD30-\uDD63\uDE00-\uDF36\uDF40-\uDF55\uDF60-\uDF67]|\uD802[\uDC00-\uDC05\uDC08\uDC0A-\uDC35\uDC37\uDC38\uDC3C\uDC3F-\uDC55\uDC60-\uDC76\uDC80-\uDC9E\uDCE0-\uDCF2\uDCF4\uDCF5\uDD00-\uDD15\uDD20-\uDD39\uDD80-\uDDB7\uDDBE\uDDBF\uDE00\uDE10-\uDE13\uDE15-\uDE17\uDE19-\uDE33\uDE60-\uDE7C\uDE80-\uDE9C\uDEC0-\uDEC7\uDEC9-\uDEE4\uDF00-\uDF35\uDF40-\uDF55\uDF60-\uDF72\uDF80-\uDF91]|\uD803[\uDC00-\uDC48\uDC80-\uDCB2\uDCC0-\uDCF2]|\uD804[\uDC03-\uDC37\uDC83-\uDCAF\uDCD0-\uDCE8\uDD03-\uDD26\uDD50-\uDD72\uDD76\uDD83-\uDDB2\uDDC1-\uDDC4\uDDDA\uDDDC\uDE00-\uDE11\uDE13-\uDE2B\uDE80-\uDE86\uDE88\uDE8A-\uDE8D\uDE8F-\uDE9D\uDE9F-\uDEA8\uDEB0-\uDEDE\uDF05-\uDF0C\uDF0F\uDF10\uDF13-\uDF28\uDF2A-\uDF30\uDF32\uDF33\uDF35-\uDF39\uDF3D\uDF50\uDF5D-\uDF61]|\uD805[\uDC00-\uDC34\uDC47-\uDC4A\uDC80-\uDCAF\uDCC4\uDCC5\uDCC7\uDD80-\uDDAE\uDDD8-\uDDDB\uDE00-\uDE2F\uDE44\uDE80-\uDEAA\uDF00-\uDF19]|\uD806[\uDCA0-\uDCDF\uDCFF\uDE00\uDE0B-\uDE32\uDE3A\uDE50\uDE5C-\uDE83\uDE86-\uDE89\uDEC0-\uDEF8]|\uD807[\uDC00-\uDC08\uDC0A-\uDC2E\uDC40\uDC72-\uDC8F\uDD00-\uDD06\uDD08\uDD09\uDD0B-\uDD30\uDD46]|\uD808[\uDC00-\uDF99]|\uD809[\uDC00-\uDC6E\uDC80-\uDD43]|[\uD80C\uD81C-\uD820\uD840-\uD868\uD86A-\uD86C\uD86F-\uD872\uD874-\uD879][\uDC00-\uDFFF]|\uD80D[\uDC00-\uDC2E]|\uD811[\uDC00-\uDE46]|\uD81A[\uDC00-\uDE38\uDE40-\uDE5E\uDED0-\uDEED\uDF00-\uDF2F\uDF40-\uDF43\uDF63-\uDF77\uDF7D-\uDF8F]|\uD81B[\uDF00-\uDF44\uDF50\uDF93-\uDF9F\uDFE0\uDFE1]|\uD821[\uDC00-\uDFEC]|\uD822[\uDC00-\uDEF2]|\uD82C[\uDC00-\uDD1E\uDD70-\uDEFB]|\uD82F[\uDC00-\uDC6A\uDC70-\uDC7C\uDC80-\uDC88\uDC90-\uDC99]|\uD835[\uDC00-\uDC54\uDC56-\uDC9C\uDC9E\uDC9F\uDCA2\uDCA5\uDCA6\uDCA9-\uDCAC\uDCAE-\uDCB9\uDCBB\uDCBD-\uDCC3\uDCC5-\uDD05\uDD07-\uDD0A\uDD0D-\uDD14\uDD16-\uDD1C\uDD1E-\uDD39\uDD3B-\uDD3E\uDD40-\uDD44\uDD46\uDD4A-\uDD50\uDD52-\uDEA5\uDEA8-\uDEC0\uDEC2-\uDEDA\uDEDC-\uDEFA\uDEFC-\uDF14\uDF16-\uDF34\uDF36-\uDF4E\uDF50-\uDF6E\uDF70-\uDF88\uDF8A-\uDFA8\uDFAA-\uDFC2\uDFC4-\uDFCB]|\uD83A[\uDC00-\uDCC4\uDD00-\uDD43]|\uD83B[\uDE00-\uDE03\uDE05-\uDE1F\uDE21\uDE22\uDE24\uDE27\uDE29-\uDE32\uDE34-\uDE37\uDE39\uDE3B\uDE42\uDE47\uDE49\uDE4B\uDE4D-\uDE4F\uDE51\uDE52\uDE54\uDE57\uDE59\uDE5B\uDE5D\uDE5F\uDE61\uDE62\uDE64\uDE67-\uDE6A\uDE6C-\uDE72\uDE74-\uDE77\uDE79-\uDE7C\uDE7E\uDE80-\uDE89\uDE8B-\uDE9B\uDEA1-\uDEA3\uDEA5-\uDEA9\uDEAB-\uDEBB]|\uD869[\uDC00-\uDED6\uDF00-\uDFFF]|\uD86D[\uDC00-\uDF34\uDF40-\uDFFF]|\uD86E[\uDC00-\uDC1D\uDC20-\uDFFF]|\uD873[\uDC00-\uDEA1\uDEB0-\uDFFF]|\uD87A[\uDC00-\uDFE0]|\uD87E[\uDC00-\uDE1D]/;
    module.exports.ID_Continue = /[\xAA\xB5\xBA\xC0-\xD6\xD8-\xF6\xF8-\u02C1\u02C6-\u02D1\u02E0-\u02E4\u02EC\u02EE\u0300-\u0374\u0376\u0377\u037A-\u037D\u037F\u0386\u0388-\u038A\u038C\u038E-\u03A1\u03A3-\u03F5\u03F7-\u0481\u0483-\u0487\u048A-\u052F\u0531-\u0556\u0559\u0561-\u0587\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7\u05D0-\u05EA\u05F0-\u05F2\u0610-\u061A\u0620-\u0669\u066E-\u06D3\u06D5-\u06DC\u06DF-\u06E8\u06EA-\u06FC\u06FF\u0710-\u074A\u074D-\u07B1\u07C0-\u07F5\u07FA\u0800-\u082D\u0840-\u085B\u0860-\u086A\u08A0-\u08B4\u08B6-\u08BD\u08D4-\u08E1\u08E3-\u0963\u0966-\u096F\u0971-\u0983\u0985-\u098C\u098F\u0990\u0993-\u09A8\u09AA-\u09B0\u09B2\u09B6-\u09B9\u09BC-\u09C4\u09C7\u09C8\u09CB-\u09CE\u09D7\u09DC\u09DD\u09DF-\u09E3\u09E6-\u09F1\u09FC\u0A01-\u0A03\u0A05-\u0A0A\u0A0F\u0A10\u0A13-\u0A28\u0A2A-\u0A30\u0A32\u0A33\u0A35\u0A36\u0A38\u0A39\u0A3C\u0A3E-\u0A42\u0A47\u0A48\u0A4B-\u0A4D\u0A51\u0A59-\u0A5C\u0A5E\u0A66-\u0A75\u0A81-\u0A83\u0A85-\u0A8D\u0A8F-\u0A91\u0A93-\u0AA8\u0AAA-\u0AB0\u0AB2\u0AB3\u0AB5-\u0AB9\u0ABC-\u0AC5\u0AC7-\u0AC9\u0ACB-\u0ACD\u0AD0\u0AE0-\u0AE3\u0AE6-\u0AEF\u0AF9-\u0AFF\u0B01-\u0B03\u0B05-\u0B0C\u0B0F\u0B10\u0B13-\u0B28\u0B2A-\u0B30\u0B32\u0B33\u0B35-\u0B39\u0B3C-\u0B44\u0B47\u0B48\u0B4B-\u0B4D\u0B56\u0B57\u0B5C\u0B5D\u0B5F-\u0B63\u0B66-\u0B6F\u0B71\u0B82\u0B83\u0B85-\u0B8A\u0B8E-\u0B90\u0B92-\u0B95\u0B99\u0B9A\u0B9C\u0B9E\u0B9F\u0BA3\u0BA4\u0BA8-\u0BAA\u0BAE-\u0BB9\u0BBE-\u0BC2\u0BC6-\u0BC8\u0BCA-\u0BCD\u0BD0\u0BD7\u0BE6-\u0BEF\u0C00-\u0C03\u0C05-\u0C0C\u0C0E-\u0C10\u0C12-\u0C28\u0C2A-\u0C39\u0C3D-\u0C44\u0C46-\u0C48\u0C4A-\u0C4D\u0C55\u0C56\u0C58-\u0C5A\u0C60-\u0C63\u0C66-\u0C6F\u0C80-\u0C83\u0C85-\u0C8C\u0C8E-\u0C90\u0C92-\u0CA8\u0CAA-\u0CB3\u0CB5-\u0CB9\u0CBC-\u0CC4\u0CC6-\u0CC8\u0CCA-\u0CCD\u0CD5\u0CD6\u0CDE\u0CE0-\u0CE3\u0CE6-\u0CEF\u0CF1\u0CF2\u0D00-\u0D03\u0D05-\u0D0C\u0D0E-\u0D10\u0D12-\u0D44\u0D46-\u0D48\u0D4A-\u0D4E\u0D54-\u0D57\u0D5F-\u0D63\u0D66-\u0D6F\u0D7A-\u0D7F\u0D82\u0D83\u0D85-\u0D96\u0D9A-\u0DB1\u0DB3-\u0DBB\u0DBD\u0DC0-\u0DC6\u0DCA\u0DCF-\u0DD4\u0DD6\u0DD8-\u0DDF\u0DE6-\u0DEF\u0DF2\u0DF3\u0E01-\u0E3A\u0E40-\u0E4E\u0E50-\u0E59\u0E81\u0E82\u0E84\u0E87\u0E88\u0E8A\u0E8D\u0E94-\u0E97\u0E99-\u0E9F\u0EA1-\u0EA3\u0EA5\u0EA7\u0EAA\u0EAB\u0EAD-\u0EB9\u0EBB-\u0EBD\u0EC0-\u0EC4\u0EC6\u0EC8-\u0ECD\u0ED0-\u0ED9\u0EDC-\u0EDF\u0F00\u0F18\u0F19\u0F20-\u0F29\u0F35\u0F37\u0F39\u0F3E-\u0F47\u0F49-\u0F6C\u0F71-\u0F84\u0F86-\u0F97\u0F99-\u0FBC\u0FC6\u1000-\u1049\u1050-\u109D\u10A0-\u10C5\u10C7\u10CD\u10D0-\u10FA\u10FC-\u1248\u124A-\u124D\u1250-\u1256\u1258\u125A-\u125D\u1260-\u1288\u128A-\u128D\u1290-\u12B0\u12B2-\u12B5\u12B8-\u12BE\u12C0\u12C2-\u12C5\u12C8-\u12D6\u12D8-\u1310\u1312-\u1315\u1318-\u135A\u135D-\u135F\u1380-\u138F\u13A0-\u13F5\u13F8-\u13FD\u1401-\u166C\u166F-\u167F\u1681-\u169A\u16A0-\u16EA\u16EE-\u16F8\u1700-\u170C\u170E-\u1714\u1720-\u1734\u1740-\u1753\u1760-\u176C\u176E-\u1770\u1772\u1773\u1780-\u17D3\u17D7\u17DC\u17DD\u17E0-\u17E9\u180B-\u180D\u1810-\u1819\u1820-\u1877\u1880-\u18AA\u18B0-\u18F5\u1900-\u191E\u1920-\u192B\u1930-\u193B\u1946-\u196D\u1970-\u1974\u1980-\u19AB\u19B0-\u19C9\u19D0-\u19D9\u1A00-\u1A1B\u1A20-\u1A5E\u1A60-\u1A7C\u1A7F-\u1A89\u1A90-\u1A99\u1AA7\u1AB0-\u1ABD\u1B00-\u1B4B\u1B50-\u1B59\u1B6B-\u1B73\u1B80-\u1BF3\u1C00-\u1C37\u1C40-\u1C49\u1C4D-\u1C7D\u1C80-\u1C88\u1CD0-\u1CD2\u1CD4-\u1CF9\u1D00-\u1DF9\u1DFB-\u1F15\u1F18-\u1F1D\u1F20-\u1F45\u1F48-\u1F4D\u1F50-\u1F57\u1F59\u1F5B\u1F5D\u1F5F-\u1F7D\u1F80-\u1FB4\u1FB6-\u1FBC\u1FBE\u1FC2-\u1FC4\u1FC6-\u1FCC\u1FD0-\u1FD3\u1FD6-\u1FDB\u1FE0-\u1FEC\u1FF2-\u1FF4\u1FF6-\u1FFC\u203F\u2040\u2054\u2071\u207F\u2090-\u209C\u20D0-\u20DC\u20E1\u20E5-\u20F0\u2102\u2107\u210A-\u2113\u2115\u2119-\u211D\u2124\u2126\u2128\u212A-\u212D\u212F-\u2139\u213C-\u213F\u2145-\u2149\u214E\u2160-\u2188\u2C00-\u2C2E\u2C30-\u2C5E\u2C60-\u2CE4\u2CEB-\u2CF3\u2D00-\u2D25\u2D27\u2D2D\u2D30-\u2D67\u2D6F\u2D7F-\u2D96\u2DA0-\u2DA6\u2DA8-\u2DAE\u2DB0-\u2DB6\u2DB8-\u2DBE\u2DC0-\u2DC6\u2DC8-\u2DCE\u2DD0-\u2DD6\u2DD8-\u2DDE\u2DE0-\u2DFF\u2E2F\u3005-\u3007\u3021-\u302F\u3031-\u3035\u3038-\u303C\u3041-\u3096\u3099\u309A\u309D-\u309F\u30A1-\u30FA\u30FC-\u30FF\u3105-\u312E\u3131-\u318E\u31A0-\u31BA\u31F0-\u31FF\u3400-\u4DB5\u4E00-\u9FEA\uA000-\uA48C\uA4D0-\uA4FD\uA500-\uA60C\uA610-\uA62B\uA640-\uA66F\uA674-\uA67D\uA67F-\uA6F1\uA717-\uA71F\uA722-\uA788\uA78B-\uA7AE\uA7B0-\uA7B7\uA7F7-\uA827\uA840-\uA873\uA880-\uA8C5\uA8D0-\uA8D9\uA8E0-\uA8F7\uA8FB\uA8FD\uA900-\uA92D\uA930-\uA953\uA960-\uA97C\uA980-\uA9C0\uA9CF-\uA9D9\uA9E0-\uA9FE\uAA00-\uAA36\uAA40-\uAA4D\uAA50-\uAA59\uAA60-\uAA76\uAA7A-\uAAC2\uAADB-\uAADD\uAAE0-\uAAEF\uAAF2-\uAAF6\uAB01-\uAB06\uAB09-\uAB0E\uAB11-\uAB16\uAB20-\uAB26\uAB28-\uAB2E\uAB30-\uAB5A\uAB5C-\uAB65\uAB70-\uABEA\uABEC\uABED\uABF0-\uABF9\uAC00-\uD7A3\uD7B0-\uD7C6\uD7CB-\uD7FB\uF900-\uFA6D\uFA70-\uFAD9\uFB00-\uFB06\uFB13-\uFB17\uFB1D-\uFB28\uFB2A-\uFB36\uFB38-\uFB3C\uFB3E\uFB40\uFB41\uFB43\uFB44\uFB46-\uFBB1\uFBD3-\uFD3D\uFD50-\uFD8F\uFD92-\uFDC7\uFDF0-\uFDFB\uFE00-\uFE0F\uFE20-\uFE2F\uFE33\uFE34\uFE4D-\uFE4F\uFE70-\uFE74\uFE76-\uFEFC\uFF10-\uFF19\uFF21-\uFF3A\uFF3F\uFF41-\uFF5A\uFF66-\uFFBE\uFFC2-\uFFC7\uFFCA-\uFFCF\uFFD2-\uFFD7\uFFDA-\uFFDC]|\uD800[\uDC00-\uDC0B\uDC0D-\uDC26\uDC28-\uDC3A\uDC3C\uDC3D\uDC3F-\uDC4D\uDC50-\uDC5D\uDC80-\uDCFA\uDD40-\uDD74\uDDFD\uDE80-\uDE9C\uDEA0-\uDED0\uDEE0\uDF00-\uDF1F\uDF2D-\uDF4A\uDF50-\uDF7A\uDF80-\uDF9D\uDFA0-\uDFC3\uDFC8-\uDFCF\uDFD1-\uDFD5]|\uD801[\uDC00-\uDC9D\uDCA0-\uDCA9\uDCB0-\uDCD3\uDCD8-\uDCFB\uDD00-\uDD27\uDD30-\uDD63\uDE00-\uDF36\uDF40-\uDF55\uDF60-\uDF67]|\uD802[\uDC00-\uDC05\uDC08\uDC0A-\uDC35\uDC37\uDC38\uDC3C\uDC3F-\uDC55\uDC60-\uDC76\uDC80-\uDC9E\uDCE0-\uDCF2\uDCF4\uDCF5\uDD00-\uDD15\uDD20-\uDD39\uDD80-\uDDB7\uDDBE\uDDBF\uDE00-\uDE03\uDE05\uDE06\uDE0C-\uDE13\uDE15-\uDE17\uDE19-\uDE33\uDE38-\uDE3A\uDE3F\uDE60-\uDE7C\uDE80-\uDE9C\uDEC0-\uDEC7\uDEC9-\uDEE6\uDF00-\uDF35\uDF40-\uDF55\uDF60-\uDF72\uDF80-\uDF91]|\uD803[\uDC00-\uDC48\uDC80-\uDCB2\uDCC0-\uDCF2]|\uD804[\uDC00-\uDC46\uDC66-\uDC6F\uDC7F-\uDCBA\uDCD0-\uDCE8\uDCF0-\uDCF9\uDD00-\uDD34\uDD36-\uDD3F\uDD50-\uDD73\uDD76\uDD80-\uDDC4\uDDCA-\uDDCC\uDDD0-\uDDDA\uDDDC\uDE00-\uDE11\uDE13-\uDE37\uDE3E\uDE80-\uDE86\uDE88\uDE8A-\uDE8D\uDE8F-\uDE9D\uDE9F-\uDEA8\uDEB0-\uDEEA\uDEF0-\uDEF9\uDF00-\uDF03\uDF05-\uDF0C\uDF0F\uDF10\uDF13-\uDF28\uDF2A-\uDF30\uDF32\uDF33\uDF35-\uDF39\uDF3C-\uDF44\uDF47\uDF48\uDF4B-\uDF4D\uDF50\uDF57\uDF5D-\uDF63\uDF66-\uDF6C\uDF70-\uDF74]|\uD805[\uDC00-\uDC4A\uDC50-\uDC59\uDC80-\uDCC5\uDCC7\uDCD0-\uDCD9\uDD80-\uDDB5\uDDB8-\uDDC0\uDDD8-\uDDDD\uDE00-\uDE40\uDE44\uDE50-\uDE59\uDE80-\uDEB7\uDEC0-\uDEC9\uDF00-\uDF19\uDF1D-\uDF2B\uDF30-\uDF39]|\uD806[\uDCA0-\uDCE9\uDCFF\uDE00-\uDE3E\uDE47\uDE50-\uDE83\uDE86-\uDE99\uDEC0-\uDEF8]|\uD807[\uDC00-\uDC08\uDC0A-\uDC36\uDC38-\uDC40\uDC50-\uDC59\uDC72-\uDC8F\uDC92-\uDCA7\uDCA9-\uDCB6\uDD00-\uDD06\uDD08\uDD09\uDD0B-\uDD36\uDD3A\uDD3C\uDD3D\uDD3F-\uDD47\uDD50-\uDD59]|\uD808[\uDC00-\uDF99]|\uD809[\uDC00-\uDC6E\uDC80-\uDD43]|[\uD80C\uD81C-\uD820\uD840-\uD868\uD86A-\uD86C\uD86F-\uD872\uD874-\uD879][\uDC00-\uDFFF]|\uD80D[\uDC00-\uDC2E]|\uD811[\uDC00-\uDE46]|\uD81A[\uDC00-\uDE38\uDE40-\uDE5E\uDE60-\uDE69\uDED0-\uDEED\uDEF0-\uDEF4\uDF00-\uDF36\uDF40-\uDF43\uDF50-\uDF59\uDF63-\uDF77\uDF7D-\uDF8F]|\uD81B[\uDF00-\uDF44\uDF50-\uDF7E\uDF8F-\uDF9F\uDFE0\uDFE1]|\uD821[\uDC00-\uDFEC]|\uD822[\uDC00-\uDEF2]|\uD82C[\uDC00-\uDD1E\uDD70-\uDEFB]|\uD82F[\uDC00-\uDC6A\uDC70-\uDC7C\uDC80-\uDC88\uDC90-\uDC99\uDC9D\uDC9E]|\uD834[\uDD65-\uDD69\uDD6D-\uDD72\uDD7B-\uDD82\uDD85-\uDD8B\uDDAA-\uDDAD\uDE42-\uDE44]|\uD835[\uDC00-\uDC54\uDC56-\uDC9C\uDC9E\uDC9F\uDCA2\uDCA5\uDCA6\uDCA9-\uDCAC\uDCAE-\uDCB9\uDCBB\uDCBD-\uDCC3\uDCC5-\uDD05\uDD07-\uDD0A\uDD0D-\uDD14\uDD16-\uDD1C\uDD1E-\uDD39\uDD3B-\uDD3E\uDD40-\uDD44\uDD46\uDD4A-\uDD50\uDD52-\uDEA5\uDEA8-\uDEC0\uDEC2-\uDEDA\uDEDC-\uDEFA\uDEFC-\uDF14\uDF16-\uDF34\uDF36-\uDF4E\uDF50-\uDF6E\uDF70-\uDF88\uDF8A-\uDFA8\uDFAA-\uDFC2\uDFC4-\uDFCB\uDFCE-\uDFFF]|\uD836[\uDE00-\uDE36\uDE3B-\uDE6C\uDE75\uDE84\uDE9B-\uDE9F\uDEA1-\uDEAF]|\uD838[\uDC00-\uDC06\uDC08-\uDC18\uDC1B-\uDC21\uDC23\uDC24\uDC26-\uDC2A]|\uD83A[\uDC00-\uDCC4\uDCD0-\uDCD6\uDD00-\uDD4A\uDD50-\uDD59]|\uD83B[\uDE00-\uDE03\uDE05-\uDE1F\uDE21\uDE22\uDE24\uDE27\uDE29-\uDE32\uDE34-\uDE37\uDE39\uDE3B\uDE42\uDE47\uDE49\uDE4B\uDE4D-\uDE4F\uDE51\uDE52\uDE54\uDE57\uDE59\uDE5B\uDE5D\uDE5F\uDE61\uDE62\uDE64\uDE67-\uDE6A\uDE6C-\uDE72\uDE74-\uDE77\uDE79-\uDE7C\uDE7E\uDE80-\uDE89\uDE8B-\uDE9B\uDEA1-\uDEA3\uDEA5-\uDEA9\uDEAB-\uDEBB]|\uD869[\uDC00-\uDED6\uDF00-\uDFFF]|\uD86D[\uDC00-\uDF34\uDF40-\uDFFF]|\uD86E[\uDC00-\uDC1D\uDC20-\uDFFF]|\uD873[\uDC00-\uDEA1\uDEB0-\uDFFF]|\uD87A[\uDC00-\uDFE0]|\uD87E[\uDC00-\uDE1D]|\uDB40[\uDD00-\uDDEF]/;
  }
});

// node_modules/json5/lib/util.js
var require_util = __commonJS({
  "node_modules/json5/lib/util.js"(exports, module) {
    var unicode = require_unicode();
    module.exports = {
      isSpaceSeparator(c) {
        return typeof c === "string" && unicode.Space_Separator.test(c);
      },
      isIdStartChar(c) {
        return typeof c === "string" && (c >= "a" && c <= "z" || c >= "A" && c <= "Z" || c === "$" || c === "_" || unicode.ID_Start.test(c));
      },
      isIdContinueChar(c) {
        return typeof c === "string" && (c >= "a" && c <= "z" || c >= "A" && c <= "Z" || c >= "0" && c <= "9" || c === "$" || c === "_" || c === "\u200C" || c === "\u200D" || unicode.ID_Continue.test(c));
      },
      isDigit(c) {
        return typeof c === "string" && /[0-9]/.test(c);
      },
      isHexDigit(c) {
        return typeof c === "string" && /[0-9A-Fa-f]/.test(c);
      }
    };
  }
});

// node_modules/json5/lib/parse.js
var require_parse = __commonJS({
  "node_modules/json5/lib/parse.js"(exports, module) {
    var util = require_util();
    var source;
    var parseState;
    var stack;
    var pos;
    var line;
    var column;
    var token;
    var key;
    var root;
    module.exports = function parse(text, reviver) {
      source = String(text);
      parseState = "start";
      stack = [];
      pos = 0;
      line = 1;
      column = 0;
      token = void 0;
      key = void 0;
      root = void 0;
      do {
        token = lex();
        parseStates[parseState]();
      } while (token.type !== "eof");
      if (typeof reviver === "function") {
        return internalize({ "": root }, "", reviver);
      }
      return root;
    };
    function internalize(holder, name, reviver) {
      const value = holder[name];
      if (value != null && typeof value === "object") {
        if (Array.isArray(value)) {
          for (let i = 0; i < value.length; i++) {
            const key2 = String(i);
            const replacement = internalize(value, key2, reviver);
            if (replacement === void 0) {
              delete value[key2];
            } else {
              Object.defineProperty(value, key2, {
                value: replacement,
                writable: true,
                enumerable: true,
                configurable: true
              });
            }
          }
        } else {
          for (const key2 in value) {
            const replacement = internalize(value, key2, reviver);
            if (replacement === void 0) {
              delete value[key2];
            } else {
              Object.defineProperty(value, key2, {
                value: replacement,
                writable: true,
                enumerable: true,
                configurable: true
              });
            }
          }
        }
      }
      return reviver.call(holder, name, value);
    }
    var lexState;
    var buffer;
    var doubleQuote;
    var sign;
    var c;
    function lex() {
      lexState = "default";
      buffer = "";
      doubleQuote = false;
      sign = 1;
      for (; ; ) {
        c = peek();
        const token2 = lexStates[lexState]();
        if (token2) {
          return token2;
        }
      }
    }
    function peek() {
      if (source[pos]) {
        return String.fromCodePoint(source.codePointAt(pos));
      }
    }
    function read() {
      const c2 = peek();
      if (c2 === "\n") {
        line++;
        column = 0;
      } else if (c2) {
        column += c2.length;
      } else {
        column++;
      }
      if (c2) {
        pos += c2.length;
      }
      return c2;
    }
    var lexStates = {
      default() {
        switch (c) {
          case "	":
          case "\v":
          case "\f":
          case " ":
          case "\xA0":
          case "\uFEFF":
          case "\n":
          case "\r":
          case "\u2028":
          case "\u2029":
            read();
            return;
          case "/":
            read();
            lexState = "comment";
            return;
          case void 0:
            read();
            return newToken("eof");
        }
        if (util.isSpaceSeparator(c)) {
          read();
          return;
        }
        return lexStates[parseState]();
      },
      comment() {
        switch (c) {
          case "*":
            read();
            lexState = "multiLineComment";
            return;
          case "/":
            read();
            lexState = "singleLineComment";
            return;
        }
        throw invalidChar(read());
      },
      multiLineComment() {
        switch (c) {
          case "*":
            read();
            lexState = "multiLineCommentAsterisk";
            return;
          case void 0:
            throw invalidChar(read());
        }
        read();
      },
      multiLineCommentAsterisk() {
        switch (c) {
          case "*":
            read();
            return;
          case "/":
            read();
            lexState = "default";
            return;
          case void 0:
            throw invalidChar(read());
        }
        read();
        lexState = "multiLineComment";
      },
      singleLineComment() {
        switch (c) {
          case "\n":
          case "\r":
          case "\u2028":
          case "\u2029":
            read();
            lexState = "default";
            return;
          case void 0:
            read();
            return newToken("eof");
        }
        read();
      },
      value() {
        switch (c) {
          case "{":
          case "[":
            return newToken("punctuator", read());
          case "n":
            read();
            literal("ull");
            return newToken("null", null);
          case "t":
            read();
            literal("rue");
            return newToken("boolean", true);
          case "f":
            read();
            literal("alse");
            return newToken("boolean", false);
          case "-":
          case "+":
            if (read() === "-") {
              sign = -1;
            }
            lexState = "sign";
            return;
          case ".":
            buffer = read();
            lexState = "decimalPointLeading";
            return;
          case "0":
            buffer = read();
            lexState = "zero";
            return;
          case "1":
          case "2":
          case "3":
          case "4":
          case "5":
          case "6":
          case "7":
          case "8":
          case "9":
            buffer = read();
            lexState = "decimalInteger";
            return;
          case "I":
            read();
            literal("nfinity");
            return newToken("numeric", Infinity);
          case "N":
            read();
            literal("aN");
            return newToken("numeric", NaN);
          case '"':
          case "'":
            doubleQuote = read() === '"';
            buffer = "";
            lexState = "string";
            return;
        }
        throw invalidChar(read());
      },
      identifierNameStartEscape() {
        if (c !== "u") {
          throw invalidChar(read());
        }
        read();
        const u = unicodeEscape();
        switch (u) {
          case "$":
          case "_":
            break;
          default:
            if (!util.isIdStartChar(u)) {
              throw invalidIdentifier();
            }
            break;
        }
        buffer += u;
        lexState = "identifierName";
      },
      identifierName() {
        switch (c) {
          case "$":
          case "_":
          case "\u200C":
          case "\u200D":
            buffer += read();
            return;
          case "\\":
            read();
            lexState = "identifierNameEscape";
            return;
        }
        if (util.isIdContinueChar(c)) {
          buffer += read();
          return;
        }
        return newToken("identifier", buffer);
      },
      identifierNameEscape() {
        if (c !== "u") {
          throw invalidChar(read());
        }
        read();
        const u = unicodeEscape();
        switch (u) {
          case "$":
          case "_":
          case "\u200C":
          case "\u200D":
            break;
          default:
            if (!util.isIdContinueChar(u)) {
              throw invalidIdentifier();
            }
            break;
        }
        buffer += u;
        lexState = "identifierName";
      },
      sign() {
        switch (c) {
          case ".":
            buffer = read();
            lexState = "decimalPointLeading";
            return;
          case "0":
            buffer = read();
            lexState = "zero";
            return;
          case "1":
          case "2":
          case "3":
          case "4":
          case "5":
          case "6":
          case "7":
          case "8":
          case "9":
            buffer = read();
            lexState = "decimalInteger";
            return;
          case "I":
            read();
            literal("nfinity");
            return newToken("numeric", sign * Infinity);
          case "N":
            read();
            literal("aN");
            return newToken("numeric", NaN);
        }
        throw invalidChar(read());
      },
      zero() {
        switch (c) {
          case ".":
            buffer += read();
            lexState = "decimalPoint";
            return;
          case "e":
          case "E":
            buffer += read();
            lexState = "decimalExponent";
            return;
          case "x":
          case "X":
            buffer += read();
            lexState = "hexadecimal";
            return;
        }
        return newToken("numeric", sign * 0);
      },
      decimalInteger() {
        switch (c) {
          case ".":
            buffer += read();
            lexState = "decimalPoint";
            return;
          case "e":
          case "E":
            buffer += read();
            lexState = "decimalExponent";
            return;
        }
        if (util.isDigit(c)) {
          buffer += read();
          return;
        }
        return newToken("numeric", sign * Number(buffer));
      },
      decimalPointLeading() {
        if (util.isDigit(c)) {
          buffer += read();
          lexState = "decimalFraction";
          return;
        }
        throw invalidChar(read());
      },
      decimalPoint() {
        switch (c) {
          case "e":
          case "E":
            buffer += read();
            lexState = "decimalExponent";
            return;
        }
        if (util.isDigit(c)) {
          buffer += read();
          lexState = "decimalFraction";
          return;
        }
        return newToken("numeric", sign * Number(buffer));
      },
      decimalFraction() {
        switch (c) {
          case "e":
          case "E":
            buffer += read();
            lexState = "decimalExponent";
            return;
        }
        if (util.isDigit(c)) {
          buffer += read();
          return;
        }
        return newToken("numeric", sign * Number(buffer));
      },
      decimalExponent() {
        switch (c) {
          case "+":
          case "-":
            buffer += read();
            lexState = "decimalExponentSign";
            return;
        }
        if (util.isDigit(c)) {
          buffer += read();
          lexState = "decimalExponentInteger";
          return;
        }
        throw invalidChar(read());
      },
      decimalExponentSign() {
        if (util.isDigit(c)) {
          buffer += read();
          lexState = "decimalExponentInteger";
          return;
        }
        throw invalidChar(read());
      },
      decimalExponentInteger() {
        if (util.isDigit(c)) {
          buffer += read();
          return;
        }
        return newToken("numeric", sign * Number(buffer));
      },
      hexadecimal() {
        if (util.isHexDigit(c)) {
          buffer += read();
          lexState = "hexadecimalInteger";
          return;
        }
        throw invalidChar(read());
      },
      hexadecimalInteger() {
        if (util.isHexDigit(c)) {
          buffer += read();
          return;
        }
        return newToken("numeric", sign * Number(buffer));
      },
      string() {
        switch (c) {
          case "\\":
            read();
            buffer += escape();
            return;
          case '"':
            if (doubleQuote) {
              read();
              return newToken("string", buffer);
            }
            buffer += read();
            return;
          case "'":
            if (!doubleQuote) {
              read();
              return newToken("string", buffer);
            }
            buffer += read();
            return;
          case "\n":
          case "\r":
            throw invalidChar(read());
          case "\u2028":
          case "\u2029":
            separatorChar(c);
            break;
          case void 0:
            throw invalidChar(read());
        }
        buffer += read();
      },
      start() {
        switch (c) {
          case "{":
          case "[":
            return newToken("punctuator", read());
        }
        lexState = "value";
      },
      beforePropertyName() {
        switch (c) {
          case "$":
          case "_":
            buffer = read();
            lexState = "identifierName";
            return;
          case "\\":
            read();
            lexState = "identifierNameStartEscape";
            return;
          case "}":
            return newToken("punctuator", read());
          case '"':
          case "'":
            doubleQuote = read() === '"';
            lexState = "string";
            return;
        }
        if (util.isIdStartChar(c)) {
          buffer += read();
          lexState = "identifierName";
          return;
        }
        throw invalidChar(read());
      },
      afterPropertyName() {
        if (c === ":") {
          return newToken("punctuator", read());
        }
        throw invalidChar(read());
      },
      beforePropertyValue() {
        lexState = "value";
      },
      afterPropertyValue() {
        switch (c) {
          case ",":
          case "}":
            return newToken("punctuator", read());
        }
        throw invalidChar(read());
      },
      beforeArrayValue() {
        if (c === "]") {
          return newToken("punctuator", read());
        }
        lexState = "value";
      },
      afterArrayValue() {
        switch (c) {
          case ",":
          case "]":
            return newToken("punctuator", read());
        }
        throw invalidChar(read());
      },
      end() {
        throw invalidChar(read());
      }
    };
    function newToken(type, value) {
      return {
        type,
        value,
        line,
        column
      };
    }
    function literal(s) {
      for (const c2 of s) {
        const p = peek();
        if (p !== c2) {
          throw invalidChar(read());
        }
        read();
      }
    }
    function escape() {
      const c2 = peek();
      switch (c2) {
        case "b":
          read();
          return "\b";
        case "f":
          read();
          return "\f";
        case "n":
          read();
          return "\n";
        case "r":
          read();
          return "\r";
        case "t":
          read();
          return "	";
        case "v":
          read();
          return "\v";
        case "0":
          read();
          if (util.isDigit(peek())) {
            throw invalidChar(read());
          }
          return "\0";
        case "x":
          read();
          return hexEscape();
        case "u":
          read();
          return unicodeEscape();
        case "\n":
        case "\u2028":
        case "\u2029":
          read();
          return "";
        case "\r":
          read();
          if (peek() === "\n") {
            read();
          }
          return "";
        case "1":
        case "2":
        case "3":
        case "4":
        case "5":
        case "6":
        case "7":
        case "8":
        case "9":
          throw invalidChar(read());
        case void 0:
          throw invalidChar(read());
      }
      return read();
    }
    function hexEscape() {
      let buffer2 = "";
      let c2 = peek();
      if (!util.isHexDigit(c2)) {
        throw invalidChar(read());
      }
      buffer2 += read();
      c2 = peek();
      if (!util.isHexDigit(c2)) {
        throw invalidChar(read());
      }
      buffer2 += read();
      return String.fromCodePoint(parseInt(buffer2, 16));
    }
    function unicodeEscape() {
      let buffer2 = "";
      let count = 4;
      while (count-- > 0) {
        const c2 = peek();
        if (!util.isHexDigit(c2)) {
          throw invalidChar(read());
        }
        buffer2 += read();
      }
      return String.fromCodePoint(parseInt(buffer2, 16));
    }
    var parseStates = {
      start() {
        if (token.type === "eof") {
          throw invalidEOF();
        }
        push();
      },
      beforePropertyName() {
        switch (token.type) {
          case "identifier":
          case "string":
            key = token.value;
            parseState = "afterPropertyName";
            return;
          case "punctuator":
            pop();
            return;
          case "eof":
            throw invalidEOF();
        }
      },
      afterPropertyName() {
        if (token.type === "eof") {
          throw invalidEOF();
        }
        parseState = "beforePropertyValue";
      },
      beforePropertyValue() {
        if (token.type === "eof") {
          throw invalidEOF();
        }
        push();
      },
      beforeArrayValue() {
        if (token.type === "eof") {
          throw invalidEOF();
        }
        if (token.type === "punctuator" && token.value === "]") {
          pop();
          return;
        }
        push();
      },
      afterPropertyValue() {
        if (token.type === "eof") {
          throw invalidEOF();
        }
        switch (token.value) {
          case ",":
            parseState = "beforePropertyName";
            return;
          case "}":
            pop();
        }
      },
      afterArrayValue() {
        if (token.type === "eof") {
          throw invalidEOF();
        }
        switch (token.value) {
          case ",":
            parseState = "beforeArrayValue";
            return;
          case "]":
            pop();
        }
      },
      end() {
      }
    };
    function push() {
      let value;
      switch (token.type) {
        case "punctuator":
          switch (token.value) {
            case "{":
              value = {};
              break;
            case "[":
              value = [];
              break;
          }
          break;
        case "null":
        case "boolean":
        case "numeric":
        case "string":
          value = token.value;
          break;
      }
      if (root === void 0) {
        root = value;
      } else {
        const parent = stack[stack.length - 1];
        if (Array.isArray(parent)) {
          parent.push(value);
        } else {
          Object.defineProperty(parent, key, {
            value,
            writable: true,
            enumerable: true,
            configurable: true
          });
        }
      }
      if (value !== null && typeof value === "object") {
        stack.push(value);
        if (Array.isArray(value)) {
          parseState = "beforeArrayValue";
        } else {
          parseState = "beforePropertyName";
        }
      } else {
        const current = stack[stack.length - 1];
        if (current == null) {
          parseState = "end";
        } else if (Array.isArray(current)) {
          parseState = "afterArrayValue";
        } else {
          parseState = "afterPropertyValue";
        }
      }
    }
    function pop() {
      stack.pop();
      const current = stack[stack.length - 1];
      if (current == null) {
        parseState = "end";
      } else if (Array.isArray(current)) {
        parseState = "afterArrayValue";
      } else {
        parseState = "afterPropertyValue";
      }
    }
    function invalidChar(c2) {
      if (c2 === void 0) {
        return syntaxError(`JSON5: invalid end of input at ${line}:${column}`);
      }
      return syntaxError(`JSON5: invalid character '${formatChar(c2)}' at ${line}:${column}`);
    }
    function invalidEOF() {
      return syntaxError(`JSON5: invalid end of input at ${line}:${column}`);
    }
    function invalidIdentifier() {
      column -= 5;
      return syntaxError(`JSON5: invalid identifier character at ${line}:${column}`);
    }
    function separatorChar(c2) {
      console.warn(`JSON5: '${formatChar(c2)}' in strings is not valid ECMAScript; consider escaping`);
    }
    function formatChar(c2) {
      const replacements = {
        "'": "\\'",
        '"': '\\"',
        "\\": "\\\\",
        "\b": "\\b",
        "\f": "\\f",
        "\n": "\\n",
        "\r": "\\r",
        "	": "\\t",
        "\v": "\\v",
        "\0": "\\0",
        "\u2028": "\\u2028",
        "\u2029": "\\u2029"
      };
      if (replacements[c2]) {
        return replacements[c2];
      }
      if (c2 < " ") {
        const hexString = c2.charCodeAt(0).toString(16);
        return "\\x" + ("00" + hexString).substring(hexString.length);
      }
      return c2;
    }
    function syntaxError(message) {
      const err = new SyntaxError(message);
      err.lineNumber = line;
      err.columnNumber = column;
      return err;
    }
  }
});

// node_modules/json5/lib/stringify.js
var require_stringify = __commonJS({
  "node_modules/json5/lib/stringify.js"(exports, module) {
    var util = require_util();
    module.exports = function stringify(value, replacer, space) {
      const stack = [];
      let indent = "";
      let propertyList;
      let replacerFunc;
      let gap = "";
      let quote;
      if (replacer != null && typeof replacer === "object" && !Array.isArray(replacer)) {
        space = replacer.space;
        quote = replacer.quote;
        replacer = replacer.replacer;
      }
      if (typeof replacer === "function") {
        replacerFunc = replacer;
      } else if (Array.isArray(replacer)) {
        propertyList = [];
        for (const v of replacer) {
          let item;
          if (typeof v === "string") {
            item = v;
          } else if (typeof v === "number" || v instanceof String || v instanceof Number) {
            item = String(v);
          }
          if (item !== void 0 && propertyList.indexOf(item) < 0) {
            propertyList.push(item);
          }
        }
      }
      if (space instanceof Number) {
        space = Number(space);
      } else if (space instanceof String) {
        space = String(space);
      }
      if (typeof space === "number") {
        if (space > 0) {
          space = Math.min(10, Math.floor(space));
          gap = "          ".substr(0, space);
        }
      } else if (typeof space === "string") {
        gap = space.substr(0, 10);
      }
      return serializeProperty("", { "": value });
      function serializeProperty(key, holder) {
        let value2 = holder[key];
        if (value2 != null) {
          if (typeof value2.toJSON5 === "function") {
            value2 = value2.toJSON5(key);
          } else if (typeof value2.toJSON === "function") {
            value2 = value2.toJSON(key);
          }
        }
        if (replacerFunc) {
          value2 = replacerFunc.call(holder, key, value2);
        }
        if (value2 instanceof Number) {
          value2 = Number(value2);
        } else if (value2 instanceof String) {
          value2 = String(value2);
        } else if (value2 instanceof Boolean) {
          value2 = value2.valueOf();
        }
        switch (value2) {
          case null:
            return "null";
          case true:
            return "true";
          case false:
            return "false";
        }
        if (typeof value2 === "string") {
          return quoteString(value2, false);
        }
        if (typeof value2 === "number") {
          return String(value2);
        }
        if (typeof value2 === "object") {
          return Array.isArray(value2) ? serializeArray(value2) : serializeObject(value2);
        }
        return void 0;
      }
      function quoteString(value2) {
        const quotes = {
          "'": 0.1,
          '"': 0.2
        };
        const replacements = {
          "'": "\\'",
          '"': '\\"',
          "\\": "\\\\",
          "\b": "\\b",
          "\f": "\\f",
          "\n": "\\n",
          "\r": "\\r",
          "	": "\\t",
          "\v": "\\v",
          "\0": "\\0",
          "\u2028": "\\u2028",
          "\u2029": "\\u2029"
        };
        let product = "";
        for (let i = 0; i < value2.length; i++) {
          const c = value2[i];
          switch (c) {
            case "'":
            case '"':
              quotes[c]++;
              product += c;
              continue;
            case "\0":
              if (util.isDigit(value2[i + 1])) {
                product += "\\x00";
                continue;
              }
          }
          if (replacements[c]) {
            product += replacements[c];
            continue;
          }
          if (c < " ") {
            let hexString = c.charCodeAt(0).toString(16);
            product += "\\x" + ("00" + hexString).substring(hexString.length);
            continue;
          }
          product += c;
        }
        const quoteChar = quote || Object.keys(quotes).reduce((a, b) => quotes[a] < quotes[b] ? a : b);
        product = product.replace(new RegExp(quoteChar, "g"), replacements[quoteChar]);
        return quoteChar + product + quoteChar;
      }
      function serializeObject(value2) {
        if (stack.indexOf(value2) >= 0) {
          throw TypeError("Converting circular structure to JSON5");
        }
        stack.push(value2);
        let stepback = indent;
        indent = indent + gap;
        let keys = propertyList || Object.keys(value2);
        let partial = [];
        for (const key of keys) {
          const propertyString = serializeProperty(key, value2);
          if (propertyString !== void 0) {
            let member = serializeKey(key) + ":";
            if (gap !== "") {
              member += " ";
            }
            member += propertyString;
            partial.push(member);
          }
        }
        let final;
        if (partial.length === 0) {
          final = "{}";
        } else {
          let properties;
          if (gap === "") {
            properties = partial.join(",");
            final = "{" + properties + "}";
          } else {
            let separator = ",\n" + indent;
            properties = partial.join(separator);
            final = "{\n" + indent + properties + ",\n" + stepback + "}";
          }
        }
        stack.pop();
        indent = stepback;
        return final;
      }
      function serializeKey(key) {
        if (key.length === 0) {
          return quoteString(key, true);
        }
        const firstChar = String.fromCodePoint(key.codePointAt(0));
        if (!util.isIdStartChar(firstChar)) {
          return quoteString(key, true);
        }
        for (let i = firstChar.length; i < key.length; i++) {
          if (!util.isIdContinueChar(String.fromCodePoint(key.codePointAt(i)))) {
            return quoteString(key, true);
          }
        }
        return key;
      }
      function serializeArray(value2) {
        if (stack.indexOf(value2) >= 0) {
          throw TypeError("Converting circular structure to JSON5");
        }
        stack.push(value2);
        let stepback = indent;
        indent = indent + gap;
        let partial = [];
        for (let i = 0; i < value2.length; i++) {
          const propertyString = serializeProperty(String(i), value2);
          partial.push(propertyString !== void 0 ? propertyString : "null");
        }
        let final;
        if (partial.length === 0) {
          final = "[]";
        } else {
          if (gap === "") {
            let properties = partial.join(",");
            final = "[" + properties + "]";
          } else {
            let separator = ",\n" + indent;
            let properties = partial.join(separator);
            final = "[\n" + indent + properties + ",\n" + stepback + "]";
          }
        }
        stack.pop();
        indent = stepback;
        return final;
      }
    };
  }
});

// node_modules/json5/lib/index.js
var require_lib = __commonJS({
  "node_modules/json5/lib/index.js"(exports, module) {
    var parse = require_parse();
    var stringify = require_stringify();
    var JSON52 = {
      parse,
      stringify
    };
    module.exports = JSON52;
  }
});

// artifacts/decision-algorithm-evaluation.ts
import { performance } from "node:perf_hooks";
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { availableParallelism } from "node:os";
import { isMainThread, parentPort, Worker } from "node:worker_threads";

// Engine/config/game.ts
var DEFAULT_GAME_RULES = Object.freeze({
  mode: "standard",
  missingSuit: false,
  allowedSuits: ["wan", "tiao", "tong"]
});
function validateGameRules(value) {
  if (value === void 0 || value === null) return { ...DEFAULT_GAME_RULES, allowedSuits: [...DEFAULT_GAME_RULES.allowedSuits] };
  if (typeof value !== "object" || Array.isArray(value)) throw new Error("\u5BF9\u5C40\u89C4\u5219\u5FC5\u987B\u662F\u5BF9\u8C61");
  const v = value;
  if (!["standard", "three", "two"].includes(v.mode)) throw new Error("\u6E38\u620F\u6A21\u5F0F\u65E0\u6548");
  if (typeof v.missingSuit !== "boolean") throw new Error("\u7F3A\u4E00\u95E8\u5FC5\u987B\u662F\u5F00\u5173");
  if (!Array.isArray(v.allowedSuits) || v.allowedSuits.length < 2 || v.allowedSuits.length > 3 || new Set(v.allowedSuits).size !== v.allowedSuits.length || v.allowedSuits.some((s) => !["wan", "tiao", "tong"].includes(s))) throw new Error("\u53EF\u9009\u82B1\u8272\u987B\u9009\u62E9\u4E24\u79CD\u6216\u4E09\u79CD\u4E0D\u540C\u82B1\u8272");
  return { mode: v.mode, missingSuit: v.missingSuit, allowedSuits: ["wan", "tiao", "tong"].filter((s) => v.allowedSuits.includes(s)) };
}
function activePlayerIds(rules = DEFAULT_GAME_RULES) {
  return [0, 1, 2, 3].slice(0, rules.mode === "two" ? 2 : rules.mode === "three" ? 3 : 4);
}
function isFlowerPig(player, extraCard) {
  if (!player.gameRules?.missingSuit) return false;
  return new Set([
    ...player.hand,
    ...player.pengArea,
    ...player.gangArea.flatMap((g) => g.cards),
    ...extraCard ? [extraCard] : []
  ].map((c) => c.suit)).size === 3;
}
function isAllowedCard(player, card) {
  return (player.gameRules?.allowedSuits ?? DEFAULT_GAME_RULES.allowedSuits).includes(card.suit);
}
function missingSuitDistance(player) {
  if (!isFlowerPig(player)) return 0;
  const fixed = new Set([...player.pengArea, ...player.gangArea.flatMap((g) => g.cards)].map((c) => c.suit));
  const removable = ["wan", "tiao", "tong"].filter((s) => !fixed.has(s));
  return removable.length ? Math.min(...removable.map((s) => player.hand.filter((c) => c.suit === s).length)) : 14;
}
function validateGameExchange(rules, exchange) {
  if (!exchange || exchange.source !== "wall") return;
  const n = activePlayerIds(rules).length;
  const available = rules.allowedSuits.length * 36 - n * 13 - 1;
  const count = exchange.mode === "equal" ? exchange.count : exchange.maxCount;
  const required = exchange.mode === "free" ? Math.min(count, 14) + (n - 1) * Math.min(count, 13) : count * n;
  if (required > available) throw new Error(`\u5F53\u524D\u4EBA\u6570\u4E0E\u82B1\u8272\u914D\u7F6E\u4E0B\uFF0C\u724C\u5899\u9012\u8865\u6BCF\u4EBA\u6700\u591A\u53EF\u6362 ${Math.floor(available / n)} \u5F20`);
}

// Engine/types/card.ts
var YI_JI = { suit: "tiao", rank: 1 };
var BA_TONG = { suit: "tong", rank: 8 };
var CHANG_JI = [YI_JI, BA_TONG];
function cardEq(a, b) {
  return a.suit === b.suit && a.rank === b.rank;
}
function isChangJi(card, changJiCards = CHANG_JI) {
  return changJiCards.some((c) => cardEq(c, card));
}
var SUIT_ORDER = { wan: 0, tiao: 1, tong: 2 };
function cardSort(cards) {
  return [...cards].sort((a, b) => {
    const suitDiff = SUIT_ORDER[a.suit] - SUIT_ORDER[b.suit];
    if (suitDiff !== 0) return suitDiff;
    return a.rank - b.rank;
  });
}
function cardKey(card) {
  const suitNames = { wan: "w", tiao: "t", tong: "T" };
  return `${suitNames[card.suit]}${card.rank}`;
}
function cardsToCountMap(cards) {
  const map = /* @__PURE__ */ new Map();
  for (const c of cards) {
    const k = cardKey(c);
    map.set(k, (map.get(k) ?? 0) + 1);
  }
  return map;
}
function allCards() {
  const suits = ["wan", "tiao", "tong"];
  const cards = [];
  for (const suit of suits) {
    for (let rank = 1; rank <= 9; rank++) {
      for (let i = 0; i < 4; i++) {
        cards.push({ suit, rank });
      }
    }
  }
  return cards;
}

// Engine/config/exchange.ts
function validateOpeningExchange(value) {
  if (value == null) return null;
  if (typeof value !== "object" || Array.isArray(value)) throw new Error("\u6362\u724C\u89C4\u5219\u5FC5\u987B\u662F\u5BF9\u8C61");
  const r = value;
  if (typeof r.sameSuit !== "boolean") throw new Error("\u6362\u724C\u540C\u82B1\u8272\u9009\u9879\u5FC5\u987B\u4E3A\u5E03\u5C14\u503C");
  if (r.mode === "equal") {
    const limit = r.sameSuit ? 5 : 13;
    if (!Number.isInteger(r.count) || r.count < 1 || r.count > limit) throw new Error(`\u7B49\u91CF\u6362\u724C\u6570\u91CF\u5FC5\u987B\u4E3A1\uFF5E${limit}`);
    if (r.source !== "players" && r.source !== "wall") throw new Error("\u65E0\u6548\u7684\u6362\u724C\u6765\u6E90");
    return { mode: "equal", count: r.count, sameSuit: r.sameSuit, source: r.source };
  }
  if (r.mode === "free") {
    if (r.source !== "wall") throw new Error("\u81EA\u7531\u6362\u724C\u53EA\u80FD\u4ECE\u724C\u5899\u9012\u8865");
    if (!Number.isInteger(r.maxCount) || r.maxCount < 0 || r.maxCount > 14) throw new Error("\u81EA\u7531\u6362\u724C\u4E0A\u9650\u5FC5\u987B\u4E3A0\uFF5E14");
    return { mode: "free", maxCount: r.maxCount, sameSuit: r.sameSuit, source: "wall" };
  }
  throw new Error("\u65E0\u6548\u7684\u6362\u724C\u6A21\u5F0F");
}
function validateExchangeCards(hand, cards, rules) {
  if (!Array.isArray(cards) || cards.length > 14) return "\u6362\u724C\u5FC5\u987B\u662F\u81F3\u591A14\u5F20\u724C\u7684\u6570\u7EC4";
  const max = rules.mode === "equal" ? rules.count : Math.min(rules.maxCount, hand.length);
  if (cards.length > max || rules.mode === "equal" && cards.length !== max) return "\u6362\u724C\u6570\u91CF\u4E0D\u7B26\u5408\u89C4\u5219";
  const remaining = cardsToCountMap([...hand]);
  for (const card of cards) {
    if (!card || !["wan", "tiao", "tong"].includes(card.suit) || !Number.isInteger(card.rank) || card.rank < 1 || card.rank > 9) return "\u6362\u724C\u5305\u542B\u975E\u6CD5\u724C\u9762";
    const key = cardKey(card);
    if (!(remaining.get(key) ?? 0)) return "\u6240\u9009\u724C\u8D85\u8FC7\u624B\u724C\u4E2D\u5B9E\u9645\u6301\u6709\u6570\u91CF";
    remaining.set(key, remaining.get(key) - 1);
  }
  if (rules.sameSuit && new Set(cards.map((card) => card.suit)).size > 1) return "\u6362\u51FA\u7684\u724C\u5FC5\u987B\u540C\u82B1\u8272";
  return null;
}
function defaultExchangeCards(hand, rules) {
  if (rules.mode === "free") return [];
  const sorted = cardSort([...hand]);
  const eligible = rules.sameSuit ? ["wan", "tiao", "tong"].map((suit) => sorted.filter((c) => c.suit === suit)).find((cards) => cards.length >= rules.count) : sorted;
  if (!eligible || eligible.length < rules.count) throw new Error("\u5F53\u524D\u624B\u724C\u65E0\u6CD5\u6EE1\u8DB3\u6362\u724C\u89C4\u5219");
  return eligible.slice(0, rules.count).map((card) => ({ ...card }));
}

// Engine/core/table.ts
function createSeededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = state + 1831565813 >>> 0;
    let value = state;
    value = Math.imul(value ^ value >>> 15, value | 1);
    value ^= value + Math.imul(value ^ value >>> 7, value | 61);
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  };
}
function shuffle(arr, random = Math.random) {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
function createWall(allCards2, random = Math.random) {
  return shuffle(allCards2, random);
}
function isCompleteWall(cards, suits = ["wan", "tiao", "tong"]) {
  if (cards.length !== suits.length * 36) return false;
  const expected = /* @__PURE__ */ new Map();
  const actual = /* @__PURE__ */ new Map();
  for (const card of allCards().filter((c) => suits.includes(c.suit))) expected.set(cardKey(card), (expected.get(cardKey(card)) ?? 0) + 1);
  for (const card of cards) actual.set(cardKey(card), (actual.get(cardKey(card)) ?? 0) + 1);
  return [...expected].every(([key, count]) => actual.get(key) === count);
}
function deal(wall, dealer, order = [0, 1, 2, 3]) {
  const remaining = [...wall];
  const hands = { 0: [], 1: [], 2: [], 3: [] };
  const steps = [];
  const startIdx = order.indexOf(dealer);
  for (let round2 = 0; round2 < 3; round2++) {
    for (let i = 0; i < order.length; i++) {
      const playerIdx = order[(startIdx + i) % order.length];
      const cards = [];
      for (let j = 0; j < 4; j++) {
        const card = remaining.pop();
        hands[playerIdx].push(card);
        cards.push({ ...card });
      }
      steps.push({ playerId: playerIdx, cards });
    }
  }
  for (let i = 0; i < order.length; i++) {
    const playerIdx = order[(startIdx + i) % order.length];
    const card = remaining.pop();
    hands[playerIdx].push(card);
    steps.push({ playerId: playerIdx, cards: [{ ...card }] });
  }
  const dealerCard = remaining.pop();
  hands[dealer].push(dealerCard);
  steps.push({ playerId: dealer, cards: [{ ...dealerCard }] });
  for (const id of [0, 1, 2, 3]) {
    hands[id] = cardSort(hands[id]);
  }
  return { hands, remaining, steps };
}
function draw(wall) {
  if (wall.length === 0) return null;
  const remaining = [...wall];
  const card = remaining.pop();
  return { card, remaining };
}
function replaceDraw(wall) {
  if (wall.length === 0) return null;
  const remaining = [...wall];
  const card = remaining.shift();
  return { card, remaining };
}
function flipForJi(wall) {
  if (wall.length === 0) return null;
  const remaining = [...wall];
  const card = remaining.pop();
  return { card, remaining };
}
function createPlayer(id) {
  return {
    id,
    hand: [],
    pengArea: [],
    gangArea: [],
    discardHistory: [],
    isTing: false,
    isBaoTing: false,
    hasBaoTing: false
  };
}

// Engine/config/chicken.ts
var SUITS = /* @__PURE__ */ new Set(["wan", "tiao", "tong"]);
function validateCard(value, path) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${path} \u5FC5\u987B\u662F\u9EBB\u5C06\u724C`);
  }
  const card = value;
  if (!SUITS.has(card.suit) || !Number.isInteger(card.rank) || card.rank < 1 || card.rank > 9) {
    throw new Error(`${path} \u5FC5\u987B\u662F\u4E07\u3001\u6761\u3001\u7B52\u7684\u4E00\u81F3\u4E5D\u70B9\u724C`);
  }
  return { suit: card.suit, rank: card.rank };
}
function validateBoolean(value, path) {
  if (typeof value !== "boolean") throw new Error(`${path} \u5FC5\u987B\u662F\u5E03\u5C14\u503C`);
  return value;
}
function validateChickenRules(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("chickenRules \u5FC5\u987B\u662F\u5BF9\u8C61");
  }
  const root = value;
  if (!Array.isArray(root.changJiCards)) throw new Error("chickenRules.changJiCards \u5FC5\u987B\u662F\u6570\u7EC4");
  if (!root.fanPai || typeof root.fanPai !== "object") throw new Error("chickenRules.fanPai \u5FC5\u987B\u662F\u5BF9\u8C61");
  const seen = /* @__PURE__ */ new Set();
  const changJiCards = root.changJiCards.map((card, index) => validateCard(card, `chickenRules.changJiCards[${index}]`)).filter((card) => {
    const key = cardKey(card);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const rules = {
    enabled: Object.freeze({
      changJi: validateBoolean(root.enabled?.changJi ?? true, "chickenRules.enabled.changJi"),
      fanPaiJi: validateBoolean(root.enabled?.fanPaiJi ?? true, "chickenRules.enabled.fanPaiJi"),
      jinJi: validateBoolean(root.enabled?.jinJi ?? true, "chickenRules.enabled.jinJi"),
      chongFengJi: validateBoolean(root.enabled?.chongFengJi ?? true, "chickenRules.enabled.chongFengJi")
    }),
    changJiCards: Object.freeze(changJiCards),
    fanPai: Object.freeze({
      benJi: validateBoolean(root.fanPai.benJi, "chickenRules.fanPai.benJi"),
      shangXiaJi: validateBoolean(root.fanPai.shangXiaJi, "chickenRules.fanPai.shangXiaJi")
    })
  };
  return Object.freeze(rules);
}
var DEFAULT_CHICKEN_RULES = validateChickenRules({
  enabled: {
    changJi: true,
    fanPaiJi: true,
    jinJi: true,
    chongFengJi: true
  },
  changJiCards: [YI_JI, BA_TONG],
  fanPai: {
    benJi: false,
    shangXiaJi: false
  }
});
function createChickenRules(overrides = {}) {
  return validateChickenRules({
    enabled: {
      ...DEFAULT_CHICKEN_RULES.enabled,
      ...overrides.enabled
    },
    changJiCards: overrides.changJiCards ?? DEFAULT_CHICKEN_RULES.changJiCards,
    fanPai: {
      ...DEFAULT_CHICKEN_RULES.fanPai,
      ...overrides.fanPai
    }
  });
}

// Engine/config/scoring.ts
var import_json5 = __toESM(require_lib(), 1);

// Engine/config/scoring-rules.json5
var scoring_rules_default = "{\n  schemaVersion: 3,\n  scoringMode: 'detailed',\n  tierScores: [5, 15, 25, 40, 60, 100, 150, 200, 300],\n  patternScores: {\n    normal: 3,\n    da_dui_zi: 8,\n    qing_yi_se: 13,\n    qi_dui: 13,\n    long_qi_dui: 26,\n    tian_di_hu: 26,\n    bao_ting_hu: 13,\n  },\n  specialHuMultipliers: {\n    qiang_gang: 2,\n    gang_shang_hua: 2,\n    gang_shang_pao: 2,\n    tong_xing_zheng: 1,\n  },\n  suGuaDouMultiplier: 2,\n  enabledPatterns: {\n    diLong: false,\n  },\n  ji: {\n    changJiScore: 1,\n    fanPaiJiScore: 1,\n    jinJiMultiplier: 3,\n    chongFengJiMultiplier: 3,\n  },\n  gangScores: { ming: 3, an: 6, bu: 3 },\n}\n";

// Engine/config/scoring.ts
var DEFAULT_TIER_SCORES = [5, 15, 25, 40, 60, 100, 150, 200, 300];
var PATTERN_SCORE_KEYS = [
  "normal",
  "da_dui_zi",
  "qing_yi_se",
  "qi_dui",
  "long_qi_dui",
  "tian_di_hu",
  "bao_ting_hu"
];
var SPECIAL_HU = [
  "qiang_gang",
  "gang_shang_hua",
  "gang_shang_pao",
  "tong_xing_zheng"
];
var GANG_TYPES = ["ming", "an", "bu"];
var ROOT_KEYS = [
  "schemaVersion",
  "scoringMode",
  "tierScores",
  "patternScores",
  "specialHuMultipliers",
  "suGuaDouMultiplier",
  "enabledPatterns",
  "ji",
  "gangScores"
];
var JI_KEYS = [
  "changJiScore",
  "fanPaiJiScore",
  "jinJiMultiplier",
  "chongFengJiMultiplier"
];
var ENABLED_PATTERN_KEYS = ["diLong"];
function requireObject(value, path) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`${path} \u5FC5\u987B\u662F\u5BF9\u8C61`);
  return value;
}
function requireExactKeys(value, keys, path) {
  const expected = new Set(keys);
  for (const key of keys) if (!(key in value)) throw new Error(`${path}.${key} \u7F3A\u5931`);
  for (const key of Object.keys(value)) if (!expected.has(key)) throw new Error(`${path}.${key} \u662F\u672A\u77E5\u914D\u7F6E\u9879`);
}
function requireScore(value, path) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new Error(`${path} \u5FC5\u987B\u662F\u5927\u4E8E\u6216\u7B49\u4E8E 0 \u7684\u6709\u9650\u6570\u5B57`);
  }
  return value;
}
function readBooleanRecord(value, keys, path) {
  const object = requireObject(value, path);
  requireExactKeys(object, keys, path);
  return Object.fromEntries(keys.map((key) => {
    if (typeof object[key] !== "boolean") throw new Error(`${path}.${key} \u5FC5\u987B\u662F\u5E03\u5C14\u503C`);
    return [key, object[key]];
  }));
}
function readScoreRecord(value, keys, path) {
  const object = requireObject(value, path);
  requireExactKeys(object, keys, path);
  return Object.fromEntries(keys.map((key) => [key, requireScore(object[key], `${path}.${key}`)]));
}
function readTierScores(value) {
  if (!Array.isArray(value) || value.length !== 9) {
    throw new Error("scoringRules.tierScores \u5FC5\u987B\u5305\u542B0\u81F38\u9636\u51719\u4E2A\u5206\u503C");
  }
  const scores = value.map((score2, tier) => {
    const parsed = requireScore(score2, `scoringRules.tierScores[${tier}]`);
    if (!Number.isInteger(parsed)) throw new Error(`scoringRules.tierScores[${tier}] \u5FC5\u987B\u662F\u6574\u6570`);
    return parsed;
  });
  for (let tier = 1; tier < scores.length; tier++) {
    if (scores[tier] <= scores[tier - 1]) {
      throw new Error(`scoringRules.tierScores[${tier}] \u5FC5\u987B\u5927\u4E8E${tier - 1}\u9636\u5206\u503C`);
    }
  }
  return scores;
}
function freezeScoringRules(rules) {
  Object.freeze(rules.tierScores);
  Object.freeze(rules.patternScores);
  Object.freeze(rules.specialHuMultipliers);
  Object.freeze(rules.ji);
  Object.freeze(rules.gangScores);
  Object.freeze(rules.enabledPatterns);
  return Object.freeze(rules);
}
function migrateLegacyRules(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return value;
  const root = value;
  if (root.schemaVersion === 3) return value;
  if (root.schemaVersion === 2) {
    return {
      ...root,
      schemaVersion: 3,
      scoringMode: "detailed",
      tierScores: [...DEFAULT_TIER_SCORES],
      enabledPatterns: root.enabledPatterns ?? { diLong: false }
    };
  }
  if (root.schemaVersion !== 1) return value;
  const patterns = requireObject(root.patternScores, "scoringRules.patternScores");
  const ji = requireObject(root.ji, "scoringRules.ji");
  if (patterns.tian_hu !== patterns.di_hu) throw new Error("\u65E7\u89C4\u5219\u4E2D\u7684\u5929\u80E1\u4E0E\u5730\u80E1\u5206\u6570\u4E0D\u4E00\u81F4\uFF0C\u8BF7\u5148\u7EDF\u4E00");
  if (patterns.bao_ting_hu !== patterns.sha_bao_hu) throw new Error("\u65E7\u89C4\u5219\u4E2D\u7684\u62A5\u542C\u80E1\u4E0E\u6740\u62A5\u80E1\u5206\u6570\u4E0D\u4E00\u81F4\uFF0C\u8BF7\u5148\u7EDF\u4E00");
  if (ji.chongFengJiMultiplier !== ji.responsibilityJiMultiplier) {
    throw new Error("\u65E7\u89C4\u5219\u4E2D\u7684\u51B2\u950B\u9E21\u4E0E\u8D23\u4EFB\u9E21\u500D\u7387\u4E0D\u4E00\u81F4\uFF0C\u8BF7\u5148\u7EDF\u4E00");
  }
  return {
    ...root,
    schemaVersion: 3,
    scoringMode: "detailed",
    tierScores: [...DEFAULT_TIER_SCORES],
    patternScores: {
      normal: patterns.normal,
      da_dui_zi: patterns.da_dui_zi,
      qing_yi_se: patterns.qing_yi_se,
      qi_dui: patterns.qi_dui,
      long_qi_dui: patterns.long_qi_dui,
      tian_di_hu: patterns.tian_hu,
      bao_ting_hu: patterns.bao_ting_hu
    },
    ji: {
      changJiScore: ji.baseScore,
      fanPaiJiScore: ji.baseScore,
      jinJiMultiplier: ji.jinJiMultiplier,
      chongFengJiMultiplier: ji.chongFengJiMultiplier
    },
    enabledPatterns: { diLong: false }
  };
}
function validateScoringRules(value) {
  const root = requireObject(migrateLegacyRules(value), "scoringRules");
  requireExactKeys(root, ROOT_KEYS, "scoringRules");
  if (root.schemaVersion !== 3) throw new Error("scoringRules.schemaVersion \u5F53\u524D\u4EC5\u652F\u6301 1\u30012 \u6216 3");
  if (root.scoringMode !== "detailed" && root.scoringMode !== "simple") {
    throw new Error("scoringRules.scoringMode \u5FC5\u987B\u662F detailed \u6216 simple");
  }
  const ji = readScoreRecord(root.ji, JI_KEYS, "scoringRules.ji");
  return freezeScoringRules({
    schemaVersion: 3,
    scoringMode: root.scoringMode,
    tierScores: readTierScores(root.tierScores),
    patternScores: readScoreRecord(root.patternScores, PATTERN_SCORE_KEYS, "scoringRules.patternScores"),
    specialHuMultipliers: readScoreRecord(root.specialHuMultipliers, SPECIAL_HU, "scoringRules.specialHuMultipliers"),
    suGuaDouMultiplier: requireScore(root.suGuaDouMultiplier, "scoringRules.suGuaDouMultiplier"),
    enabledPatterns: readBooleanRecord(
      root.enabledPatterns,
      ENABLED_PATTERN_KEYS,
      "scoringRules.enabledPatterns"
    ),
    ji,
    gangScores: readScoreRecord(root.gangScores, GANG_TYPES, "scoringRules.gangScores")
  });
}
function parseScoringRulesJson5(source) {
  let parsed;
  try {
    parsed = import_json5.default.parse(source);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`\u8BA1\u5206\u89C4\u5219 JSON5 \u89E3\u6790\u5931\u8D25\uFF1A${detail}`);
  }
  return validateScoringRules(parsed);
}
var DEFAULT_SCORING_RULES = parseScoringRulesJson5(scoring_rules_default);
function createScoringRules(overrides = {}) {
  return validateScoringRules({
    schemaVersion: 3,
    scoringMode: overrides.scoringMode ?? DEFAULT_SCORING_RULES.scoringMode,
    tierScores: [...overrides.tierScores ?? DEFAULT_SCORING_RULES.tierScores],
    patternScores: { ...DEFAULT_SCORING_RULES.patternScores, ...overrides.patternScores },
    specialHuMultipliers: { ...DEFAULT_SCORING_RULES.specialHuMultipliers, ...overrides.specialHuMultipliers },
    suGuaDouMultiplier: overrides.suGuaDouMultiplier ?? DEFAULT_SCORING_RULES.suGuaDouMultiplier,
    enabledPatterns: {
      ...DEFAULT_SCORING_RULES.enabledPatterns,
      ...overrides.enabledPatterns
    },
    ji: { ...DEFAULT_SCORING_RULES.ji, ...overrides.ji },
    gangScores: { ...DEFAULT_SCORING_RULES.gangScores, ...overrides.gangScores }
  });
}
function getPatternScore(scoringRules, pattern) {
  if (pattern === "dan_diao") return scoringRules.patternScores.qing_yi_se;
  if (pattern === "tian_hu" || pattern === "di_hu") return scoringRules.patternScores.tian_di_hu;
  if (pattern === "bao_ting_hu" || pattern === "sha_bao_hu") return scoringRules.patternScores.bao_ting_hu;
  if (pattern === "di_long") return scoringRules.patternScores.long_qi_dui;
  return scoringRules.patternScores[pattern];
}

// Engine/core/rules.ts
function fixedMeldCount(player) {
  return Math.floor(player.pengArea.length / 3) + player.gangArea.length;
}
function canPlayerHu(player, newCard, scoringRules = DEFAULT_SCORING_RULES) {
  if (isFlowerPig(player, newCard) || !isAllowedCard(player, newCard)) return false;
  return canHuWithFixedMelds(player.hand, newCard, fixedMeldCount(player)) || isDiLong(player, newCard, false, scoringRules);
}
function canPlayerSelfDraw(player, drawnCard, scoringRules = DEFAULT_SCORING_RULES) {
  if (isFlowerPig(player) || !isAllowedCard(player, drawnCard)) return false;
  const drawnIndex = player.hand.findIndex((card) => cardEq(card, drawnCard));
  if (drawnIndex < 0) return false;
  const handBeforeDraw = [
    ...player.hand.slice(0, drawnIndex),
    ...player.hand.slice(drawnIndex + 1)
  ];
  return canHuWithFixedMelds(handBeforeDraw, drawnCard, fixedMeldCount(player)) || isDiLong({ ...player, hand: handBeforeDraw }, drawnCard, false, scoringRules);
}
function canHuWithFixedMelds(hand, newCard, meldCount) {
  return isValidHuCards(cardSort([...hand, newCard]), meldCount);
}
function isValidHuCards(cards, meldCount) {
  if (!Number.isInteger(meldCount) || meldCount < 0 || meldCount > 4) return false;
  const concealedMeldCount = 4 - meldCount;
  if (cards.length !== concealedMeldCount * 3 + 2) return false;
  if (meldCount === 0 && isQiDui(cards)) return true;
  return canFormMeldHand(cards, concealedMeldCount);
}
function isQiDui(cards) {
  if (cards.length !== 14) return false;
  const countMap = cardsToCountMap(cards);
  for (const count of countMap.values()) {
    if (count !== 2 && count !== 4) return false;
  }
  let pairCount = 0;
  for (const count of countMap.values()) {
    pairCount += Math.floor(count / 2);
  }
  return pairCount === 7;
}
function isLongQiDui(cards) {
  if (!isQiDui(cards)) return false;
  const countMap = cardsToCountMap(cards);
  for (const count of countMap.values()) {
    if (count === 4) return true;
  }
  return false;
}
function canFormMeldHand(cards, meldCount) {
  const countMap = cardsToCountMap(cards);
  for (const [key, count] of countMap) {
    if (count >= 2) {
      const tryMap = new Map(countMap);
      tryMap.set(key, count - 2);
      if (tryMap.get(key) === 0) tryMap.delete(key);
      if (canFormMeldsRec(tryMap, meldCount)) return true;
    }
  }
  return false;
}
function canFormMeldsRec(countMap, remaining) {
  if (remaining === 0) {
    return countMap.size === 0;
  }
  const keys = [...countMap.keys()].sort();
  if (keys.length === 0) return false;
  const firstKey = keys[0];
  const card = keyToCard(firstKey);
  if (!card) return false;
  const kCount = countMap.get(firstKey);
  if (kCount >= 3) {
    const tryMap = new Map(countMap);
    tryMap.set(firstKey, kCount - 3);
    if (tryMap.get(firstKey) === 0) tryMap.delete(firstKey);
    if (canFormMeldsRec(tryMap, remaining - 1)) return true;
  }
  if (card.rank <= 7) {
    const k2 = cardKey({ suit: card.suit, rank: card.rank + 1 });
    const k3 = cardKey({ suit: card.suit, rank: card.rank + 2 });
    const c2 = countMap.get(k2) ?? 0;
    const c3 = countMap.get(k3) ?? 0;
    if (c2 >= 1 && c3 >= 1) {
      const tryMap = new Map(countMap);
      tryMap.set(firstKey, kCount - 1);
      if (tryMap.get(firstKey) === 0) tryMap.delete(firstKey);
      tryMap.set(k2, c2 - 1);
      if (tryMap.get(k2) === 0) tryMap.delete(k2);
      tryMap.set(k3, c3 - 1);
      if (tryMap.get(k3) === 0) tryMap.delete(k3);
      if (canFormMeldsRec(tryMap, remaining - 1)) return true;
    }
  }
  return false;
}
function keyToCard(key) {
  const m = key.match(/^([wtT])(\d+)$/);
  if (!m) return null;
  const suitMap = { w: "wan", t: "tiao", T: "tong" };
  return { suit: suitMap[m[1]], rank: parseInt(m[2]) };
}
var PATTERN_SCORE = DEFAULT_SCORING_RULES.patternScores;
function getPatterns(context, huPlayerId, huCard, options) {
  const patterns = getPlayerPatterns(context.players[huPlayerId], huCard, options);
  if (options?.dianPaoPlayer !== void 0 && context.players[options.dianPaoPlayer]?.isBaoTing) {
    return [...patterns.filter((pattern) => pattern !== "normal"), "sha_bao_hu"];
  }
  return patterns;
}
function getPlayerPatterns(player, huCard, options) {
  const concealedCards = options?.handIncludesHuCard ? cardSort([...player.hand]) : cardSort([...player.hand, huCard]);
  const meldCount = fixedMeldCount(player);
  const allCards2 = cardSort([
    ...concealedCards,
    ...player.pengArea,
    ...player.gangArea.flatMap((entry) => entry.cards)
  ]);
  const patterns = [];
  const danDiao = isDanDiao(concealedCards, meldCount);
  if (danDiao) {
    patterns.push("dan_diao");
  } else if (isDaDuiZi(concealedCards, meldCount)) {
    patterns.push("da_dui_zi");
  }
  if (isQingYiSe(allCards2)) patterns.push("qing_yi_se");
  if (meldCount === 0 && isLongQiDui(concealedCards)) {
    patterns.push("long_qi_dui");
  } else if (meldCount === 0 && isQiDui(concealedCards)) {
    patterns.push("qi_dui");
  }
  if (isDiLong(
    player,
    huCard,
    options?.handIncludesHuCard === true,
    options?.scoringRules ?? DEFAULT_SCORING_RULES
  )) {
    patterns.push("di_long");
  }
  if (player.isBaoTing) {
    patterns.push("bao_ting_hu");
  }
  if (patterns.length === 0) {
    patterns.push("normal");
  }
  return patterns;
}
function isDanDiao(cards, meldCount) {
  return meldCount === 4 && cards.length === 2 && cardEq(cards[0], cards[1]);
}
function isDaDuiZi(cards, meldCount = 0) {
  if (!isValidHuCards(cards, meldCount)) return false;
  if (meldCount === 0 && isQiDui(cards)) return false;
  const countMap = cardsToCountMap(cards);
  let jiangFound = false;
  for (const count of countMap.values()) {
    if (count === 2) {
      if (jiangFound) return false;
      jiangFound = true;
    } else if (count !== 3 && count !== 4) {
      return false;
    }
  }
  return jiangFound;
}
function isQingYiSe(cards) {
  const suit = cards[0].suit;
  return cards.every((c) => c.suit === suit);
}
function isDiLong(player, huCard, handIncludesHuCard = false, scoringRules = DEFAULT_SCORING_RULES) {
  if (!scoringRules.enabledPatterns.diLong || player.gangArea.length !== 0) return false;
  if (player.pengArea.length !== 3) return false;
  const pengCard = player.pengArea[0];
  if (!player.pengArea.every((card) => cardEq(card, pengCard)) || !cardEq(huCard, pengCard)) {
    return false;
  }
  const readyHand = handIncludesHuCard ? removeOneCard(player.hand, huCard) : player.hand;
  if (!readyHand || readyHand.length !== 10) return false;
  const counts = cardsToCountMap(readyHand);
  return [...counts.values()].every((count) => count === 2 || count === 4) && [...counts.values()].reduce((pairs, count) => pairs + count / 2, 0) === 5;
}
function removeOneCard(cards, target) {
  const index = cards.findIndex((card) => cardEq(card, target));
  return index < 0 ? null : [...cards.slice(0, index), ...cards.slice(index + 1)];
}
function getDiLongWaitCard(player, scoringRules = DEFAULT_SCORING_RULES) {
  const card = player.pengArea[0];
  return card && isDiLong(player, card, false, scoringRules) ? { ...card } : null;
}
function isPlayerTing(player, scoringRules = DEFAULT_SCORING_RULES) {
  return getPlayerTingCards(player, scoringRules).length > 0;
}
function getPlayerTingCards(player, scoringRules = DEFAULT_SCORING_RULES) {
  if (isFlowerPig(player)) return [];
  const waits = getTingCards(player.hand, fixedMeldCount(player));
  const diLongWait = getDiLongWaitCard(player, scoringRules);
  if (diLongWait && !waits.some((card) => cardEq(card, diLongWait))) waits.push(diLongWait);
  return cardSort(waits.filter((card) => isAllowedCard(player, card) && !isFlowerPig(player, card)));
}
var BIG_HAND_PATTERNS = [
  "da_dui_zi",
  "dan_diao",
  "qing_yi_se",
  "qi_dui",
  "long_qi_dui",
  "di_long",
  "tian_hu",
  "di_hu",
  "bao_ting_hu",
  "sha_bao_hu"
];
function hasBigHandPattern(patterns) {
  return patterns.some((pattern) => BIG_HAND_PATTERNS.includes(pattern));
}
function getPlayerBigHandTingCards(player, scoringRules = DEFAULT_SCORING_RULES) {
  return getPlayerTingCards(player, scoringRules).filter((card) => hasBigHandPattern(
    getPlayerPatterns(player, card, { scoringRules })
  ));
}
function getTingCards(hand, meldCount = 0) {
  const allCards2 = allPossibleCards();
  const handKeys = new Set(hand.map(cardKey));
  const result = [];
  for (const card of allCards2) {
    const key = cardKey(card);
    const handCount = hand.filter((c) => cardKey(c) === key).length;
    if (handCount >= 4) continue;
    if (canHuWithFixedMelds(hand, card, meldCount)) {
      if (!result.some((r) => cardEq(r, card))) {
        result.push(card);
      }
    }
  }
  return cardSort(result);
}
function getBaoTingDiscards(player) {
  if (player.isBaoTing || player.hasBaoTing || player.discardHistory.length > 0 || player.pengArea.length > 0 || player.gangArea.length > 0) {
    return [];
  }
  const candidates = /* @__PURE__ */ new Map();
  for (let index = 0; index < player.hand.length; index += 1) {
    const card = player.hand[index];
    const afterDiscard = [
      ...player.hand.slice(0, index),
      ...player.hand.slice(index + 1)
    ];
    if (isPlayerTing({ ...player, hand: afterDiscard })) candidates.set(cardKey(card), card);
  }
  return cardSort([...candidates.values()]);
}
function allPossibleCards() {
  const suits = ["wan", "tiao", "tong"];
  const cards = [];
  for (const suit of suits) {
    for (let rank = 1; rank <= 9; rank++) {
      cards.push({ suit, rank });
    }
  }
  return cards;
}
function canPeng(hand, discard) {
  const k = cardKey(discard);
  return hand.filter((c) => cardKey(c) === k).length >= 2;
}
function canMingGang(hand, discard) {
  const k = cardKey(discard);
  return hand.filter((c) => cardKey(c) === k).length >= 3;
}
function canAnGang(hand) {
  const countMap = cardsToCountMap(hand);
  const results = [];
  for (const [key, count] of countMap) {
    if (count >= 4) {
      const card = keyToCard(key);
      if (card) {
        results.push([card, card, card, card]);
      }
    }
  }
  return results;
}
function calcGangScore(player, scoringRules = DEFAULT_SCORING_RULES) {
  return player.gangArea.reduce(
    (total, gang) => total + scoringRules.gangScores[gang.type],
    0
  );
}
function calcGangScoresByOpponent(players, effectiveTotals, scoringRules = DEFAULT_SCORING_RULES) {
  const result = { 0: {}, 1: {}, 2: {}, 3: {} };
  for (const player of players) {
    const targeted = player.gangArea.filter((g) => g.type === "ming");
    const targetedTotal = targeted.length * scoringRules.gangScores.ming;
    const common = Math.max(0, effectiveTotals[player.id] - targetedTotal);
    for (const opponent of players.map((p) => p.id)) {
      if (opponent === player.id) continue;
      result[player.id][opponent] = effectiveTotals[player.id] === 0 ? 0 : common + targeted.filter((g) => g.fromPlayer === opponent).length * scoringRules.gangScores.ming;
    }
  }
  return result;
}
function canBuGang(player, justDrawn) {
  if (!justDrawn) return null;
  const k = cardKey(justDrawn);
  const inPeng = player.pengArea.some((c) => cardKey(c) === k);
  if (!inPeng) return null;
  const inHand = player.hand.some((c) => cardEq(c, justDrawn));
  if (!inHand) return null;
  return justDrawn;
}
function hasTongXingZheng(player) {
  return player.gangArea.length > 0;
}
function canPlayerDianPaoHu(player, discard, context, options) {
  const scoringRules = options?.scoringRules ?? DEFAULT_SCORING_RULES;
  if (!canPlayerHu(player, discard, scoringRules)) return false;
  const patterns = getPlayerPatterns(player, discard, { scoringRules });
  const isSmallHand = patterns.length === 1 && patterns[0] === "normal";
  if (!isSmallHand) return true;
  const isGangShangPao = options?.isGangShangPao ?? context.table.lastDiscardIsGangShangPao === true;
  const discardingPlayer = context.players[context.table.currentPlayer];
  const isShaBaoHu = options?.isShaBaoHu ?? discardingPlayer?.isBaoTing === true;
  return hasTongXingZheng(player) || options?.isQiangGang === true || isGangShangPao || isShaBaoHu;
}
function getAvailableActions(player, table, context, scoringRules = DEFAULT_SCORING_RULES) {
  if (table.currentPhase === "exchange") return table.openingExchange && !table.openingExchange.submitted.includes(player.id) ? [{ type: "exchange", cards: defaultExchangeCards(player.hand, table.openingExchange.rules) }] : [];
  if (player.isBaoTing) {
    return getBaoTingAvailableActions(player, table, context, scoringRules);
  }
  const actions = [];
  const phase = table.currentPhase;
  if (phase === "discard") {
    const hand = player.hand;
    const seen = /* @__PURE__ */ new Set();
    for (const card of hand) {
      const k = cardKey(card);
      if (!seen.has(k)) {
        seen.add(k);
        actions.push({ type: "discard", card });
      }
    }
    const anGangCards = canAnGang(hand);
    for (const cards of anGangCards) {
      actions.push({ type: "an_gang", cards });
    }
    const buGangCard = canBuGang(player, table.lastDrawn);
    if (buGangCard) {
      actions.push({ type: "bu_gang", card: buGangCard });
    }
    for (const card of getBaoTingDiscards(player)) {
      actions.push({ type: "bao_ting", card });
    }
  }
  if (phase === "discard" || phase === "response") {
    if (phase === "discard" && table.lastDrawn) {
      if (canPlayerSelfDraw(player, table.lastDrawn, scoringRules)) {
        actions.push({ type: "hu" });
      }
    }
  }
  if (phase === "response") {
    const discard = table.lastDiscard;
    if (!discard) return actions;
    if (canPlayerDianPaoHu(player, discard, context, { scoringRules })) {
      actions.push({ type: "hu" });
    }
    if (canMingGang(player.hand, discard)) {
      actions.push({ type: "ming_gang", discard });
    }
    if (canPeng(player.hand, discard)) {
      actions.push({ type: "peng", discard });
    }
    actions.push({ type: "pass" });
  }
  return actions;
}
function getBaoTingAvailableActions(player, table, context, scoringRules = DEFAULT_SCORING_RULES) {
  if (table.currentPhase === "discard") {
    const drawnCard = table.lastDrawn;
    if (!drawnCard || !player.hand.some((card) => cardEq(card, drawnCard))) return [];
    const actions = [{ type: "discard", card: drawnCard }];
    if (canPlayerSelfDraw(player, drawnCard, scoringRules)) actions.push({ type: "hu" });
    return actions;
  }
  if (table.currentPhase === "response") {
    const discard = table.lastDiscard;
    if (!discard) return [];
    const actions = [];
    if (canPlayerDianPaoHu(player, discard, context, { scoringRules })) actions.push({ type: "hu" });
    actions.push({ type: "pass" });
    return actions;
  }
  return [];
}
function getFanPaiJi(flipped) {
  const newRank = flipped.rank === 9 ? 1 : flipped.rank + 1;
  return { suit: flipped.suit, rank: newRank };
}
function getFanPaiJiCards(flipped, chickenRules = DEFAULT_CHICKEN_RULES) {
  if (!chickenRules.enabled.fanPaiJi) return [];
  const cards = [getFanPaiJi(flipped)];
  if (chickenRules.fanPai.benJi) cards.push({ ...flipped });
  if (chickenRules.fanPai.shangXiaJi) {
    cards.push({ suit: flipped.suit, rank: flipped.rank === 1 ? 9 : flipped.rank - 1 });
  }
  const seen = /* @__PURE__ */ new Set();
  return cards.filter((card) => {
    const key = cardKey(card);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
function calcJiScoreFull(playerId, context, fanPaiJi, _huPlayerId, _specialHu, isTing, burnedPlayerId, scoringRules = DEFAULT_SCORING_RULES, chickenRules = DEFAULT_CHICKEN_RULES) {
  const player = context.players[playerId];
  if (playerId === burnedPlayerId) return { score: 0, isSuGuaDou: false };
  return calcOwnedJiScore(player, context.table.discardRecords, isTing, fanPaiJi, scoringRules, chickenRules);
}
function calcOwnedJiScore(player, discardRecords, isTing, fanPaiJi = void 0, scoringRules = DEFAULT_SCORING_RULES, chickenRules = DEFAULT_CHICKEN_RULES) {
  const playerId = player.id;
  const fanPaiJiCards = fanPaiJi ? Array.isArray(fanPaiJi) ? [...fanPaiJi] : [fanPaiJi] : [];
  let total = 0;
  const allCards2 = collectScoringJiCards(
    player,
    isTing,
    discardRecords
  );
  for (const card of allCards2) {
    const isCommonChicken = chickenRules.enabled.changJi && isChangJi(card, chickenRules.changJiCards);
    const isFlippedChicken = chickenRules.enabled.fanPaiJi && fanPaiJiCards.some((jiCard) => cardEq(card, jiCard));
    if (!isCommonChicken && !isFlippedChicken) continue;
    const value = isCommonChicken && isFlippedChicken && chickenRules.enabled.jinJi ? scoringRules.ji.changJiScore * scoringRules.ji.jinJiMultiplier : isCommonChicken ? scoringRules.ji.changJiScore : scoringRules.ji.fanPaiJiScore;
    total += value;
  }
  if (!chickenRules.enabled.changJi || !chickenRules.enabled.chongFengJi) {
    return { score: total, isSuGuaDou: false };
  }
  const firstGlobalChangJi = /* @__PURE__ */ new Map();
  for (const record of discardRecords) {
    const key = cardKey(record.card);
    if (isChangJi(record.card, chickenRules.changJiCards) && !firstGlobalChangJi.has(key)) {
      firstGlobalChangJi.set(key, record);
    }
  }
  for (const record of firstGlobalChangJi.values()) {
    if (record.playerId !== playerId) continue;
    if (record.claimedBy !== void 0) continue;
    const baseValue = chickenRules.enabled.fanPaiJi && chickenRules.enabled.jinJi && fanPaiJiCards.some((jiCard) => cardEq(record.card, jiCard)) ? scoringRules.ji.changJiScore * scoringRules.ji.jinJiMultiplier : scoringRules.ji.changJiScore;
    total += baseValue * (scoringRules.ji.chongFengJiMultiplier - 1);
  }
  return { score: total, isSuGuaDou: false };
}
function calcResponsibilityJiAdjustments(discardRecords, fanPaiJi, scoringRules = DEFAULT_SCORING_RULES, chickenRules = DEFAULT_CHICKEN_RULES) {
  if (!chickenRules.enabled.changJi || !chickenRules.enabled.chongFengJi) return {};
  const fanPaiJiCards = fanPaiJi ? Array.isArray(fanPaiJi) ? [...fanPaiJi] : [fanPaiJi] : [];
  const firstGlobalChangJi = /* @__PURE__ */ new Map();
  for (const record of discardRecords) {
    const key = cardKey(record.card);
    if (isChangJi(record.card, chickenRules.changJiCards) && !firstGlobalChangJi.has(key)) {
      firstGlobalChangJi.set(key, record);
    }
  }
  const adjustments = {};
  for (const record of firstGlobalChangJi.values()) {
    if (record.claimType === void 0) continue;
    const holders = record.claimType === "hu" ? record.huClaimedBy ?? (record.claimedBy === void 0 ? [] : [record.claimedBy]) : record.claimedBy === void 0 ? [] : [record.claimedBy];
    if (holders.length === 0) continue;
    const baseValue = chickenRules.enabled.fanPaiJi && chickenRules.enabled.jinJi && fanPaiJiCards.some((jiCard) => cardEq(record.card, jiCard)) ? scoringRules.ji.changJiScore * scoringRules.ji.jinJiMultiplier : scoringRules.ji.changJiScore;
    const responsibilityBonus = baseValue * (scoringRules.ji.chongFengJiMultiplier - 1);
    for (const holder of holders) {
      const byHolder = adjustments[holder] ?? {};
      byHolder[record.playerId] = (byHolder[record.playerId] ?? 0) + responsibilityBonus;
      adjustments[holder] = byHolder;
    }
  }
  return adjustments;
}
function collectScoringJiCards(player, isTing, discardRecords) {
  const ownedDiscards = [...player.discardHistory];
  for (const record of discardRecords) {
    if (record.playerId !== player.id || record.claimType === void 0) continue;
    const claimedIndex = ownedDiscards.findIndex((card) => cardEq(card, record.card));
    if (claimedIndex >= 0) ownedDiscards.splice(claimedIndex, 1);
  }
  const wonDiscards = discardRecords.filter((record) => record.claimType === "hu" && (record.huClaimedBy?.includes(player.id) || record.claimedBy === player.id)).map((record) => record.card);
  return [
    ...isTing ? player.hand : [],
    ...isTing ? wonDiscards : [],
    ...ownedDiscards,
    ...player.pengArea,
    ...player.gangArea.flatMap((g) => g.cards)
  ];
}
function getSpecialHu(huPlayerId, context, events) {
  const result = [];
  if (events.isQiangGang) result.push("qiang_gang");
  if (events.isGangShangHua) result.push("gang_shang_hua");
  if (events.isGangShangPao) result.push("gang_shang_pao");
  const player = context.players[huPlayerId];
  if (hasTongXingZheng(player)) {
    result.push("tong_xing_zheng");
  }
  return result;
}
var SPECIAL_HU_MULTIPLIER = DEFAULT_SCORING_RULES.specialHuMultipliers;
function isSuGuaDou(patterns, jiScore, paymentType = "zimo") {
  if (paymentType !== "zimo") return false;
  if (jiScore > 0) return false;
  return !hasBigHandPattern(patterns);
}

// Engine/core/settlement.ts
var PATTERN_TIERS = {
  normal: 0,
  da_dui_zi: 1,
  qing_yi_se: 2,
  qi_dui: 2,
  dan_diao: 2,
  long_qi_dui: 3,
  di_long: 3,
  tian_hu: 3,
  di_hu: 3,
  bao_ting_hu: 2,
  sha_bao_hu: 2
};
var SPECIAL_HU_TIERS = {
  qiang_gang: 1,
  gang_shang_hua: 1,
  gang_shang_pao: 1,
  tong_xing_zheng: 0
};
function calcPatternTier(patterns, specialHu, suGuaDou) {
  const effectivePatterns = new Set(patterns);
  if (effectivePatterns.has("dan_diao")) effectivePatterns.delete("da_dui_zi");
  if (effectivePatterns.has("long_qi_dui")) effectivePatterns.delete("qi_dui");
  if (effectivePatterns.has("di_long")) effectivePatterns.delete("dan_diao");
  if (effectivePatterns.has("tian_hu")) effectivePatterns.delete("di_hu");
  const patternTiers = [...effectivePatterns].reduce((total, pattern) => total + PATTERN_TIERS[pattern], 0);
  const specialTiers = [...new Set(specialHu)].reduce((total, special) => total + SPECIAL_HU_TIERS[special], 0);
  return Math.min(8, patternTiers + specialTiers + (suGuaDou ? 1 : 0));
}
function enabledChangJiCards(chickenRules) {
  return chickenRules.enabled.changJi ? chickenRules.changJiCards : [];
}
function getSettlementTingStatus(players, huPlayerId, scoringRules = DEFAULT_SCORING_RULES) {
  const huPlayers = huPlayerId === null ? [] : Array.isArray(huPlayerId) ? huPlayerId : [huPlayerId];
  const status = { 0: false, 1: false, 2: false, 3: false };
  for (const { id } of players) {
    status[id] = !isFlowerPig(players[id]) && (huPlayers.includes(id) || isPlayerTing(players[id], scoringRules));
  }
  return status;
}
function createSettlementPlayerCards(players, claimedWinningCard, fanPaiJi, discardRecords = [], changJiCards = CHANG_JI, chongFengJiEnabled = true) {
  const result = {};
  const claimedWinningCards = claimedWinningCard ? Array.isArray(claimedWinningCard) ? claimedWinningCard : [claimedWinningCard] : [];
  const firstChangJiByKind = /* @__PURE__ */ new Map();
  const fanPaiJiCards = fanPaiJi ? Array.isArray(fanPaiJi) ? [...fanPaiJi] : [fanPaiJi] : [];
  for (const record of discardRecords) {
    const key = cardKey(record.card);
    if (isChangJi(record.card, changJiCards) && !firstChangJiByKind.has(key)) {
      firstChangJiByKind.set(key, record);
    }
  }
  for (const player of players) {
    const hand = player.hand.map((card) => ({ ...card }));
    const claimed = claimedWinningCards.find((entry) => entry.playerId === player.id);
    if (claimed) {
      hand.push({ ...claimed.card });
    }
    result[player.id] = {
      id: player.id,
      hand: cardSort(hand),
      pengArea: player.pengArea.map((card) => ({ ...card })),
      gangArea: player.gangArea.map((entry) => ({
        type: entry.type,
        cards: entry.cards.map((card) => ({ ...card })),
        ...entry.fromPlayer !== void 0 ? { fromPlayer: entry.fromPlayer } : {}
      })),
      revealedJi: discardRecords.filter((record) => record.playerId === player.id).filter((record) => record.claimedBy === void 0).filter((record) => isChangJi(record.card, changJiCards) || fanPaiJiCards.some((card) => cardEq(record.card, card))).map((record) => ({
        card: { ...record.card },
        isChongFengJi: chongFengJiEnabled && firstChangJiByKind.get(cardKey(record.card)) === record
      }))
    };
  }
  return result;
}
function calcPatternScore(patterns, specialHu, isSuGuaDou2, scoringRules = DEFAULT_SCORING_RULES) {
  if (scoringRules.scoringMode === "simple") {
    return scoringRules.tierScores[calcPatternTier(patterns, specialHu, isSuGuaDou2)];
  }
  let baseScore = 0;
  for (const p of patterns) {
    baseScore += getPatternScore(scoringRules, p);
  }
  let multiplier = 1;
  for (const sh of specialHu) {
    multiplier *= scoringRules.specialHuMultipliers[sh];
  }
  let score2 = baseScore * multiplier;
  if (isSuGuaDou2) {
    score2 *= scoringRules.suGuaDouMultiplier;
  }
  return score2;
}
function isPatternPayer(payerId, huPlayerId, paymentType, dianPaoPlayer) {
  if (paymentType === "zimo") {
    return payerId !== huPlayerId;
  }
  if (paymentType === "dianpao") {
    return payerId === dianPaoPlayer;
  }
  return false;
}
function settlePairs(players, huPlayerId, paymentType, dianPaoPlayer, patternScore, jiScores, gangScores, tingStatus, responsibilityJi = {}, gangByOpponent = calcGangScoresByOpponent(players, gangScores), flowerPigPenalties = {}) {
  const results = [];
  const ids = players.map((p) => p.id);
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const a = ids[i];
      const b = ids[j];
      const result = settleOnePair(
        a,
        b,
        huPlayerId,
        paymentType,
        dianPaoPlayer,
        patternScore,
        jiScores,
        gangScores,
        tingStatus,
        responsibilityJi,
        gangByOpponent,
        flowerPigPenalties
      );
      if (result) {
        results.push(result);
      }
    }
  }
  return results;
}
function settleOnePair(x, y, huPlayerId, paymentType, dianPaoPlayer, patternScore, jiScores, gangScores, tingStatus, responsibilityJi, gangByOpponent, flowerPigPenalties = {}) {
  const components = getPairScoreComponents(
    x,
    y,
    huPlayerId,
    paymentType,
    dianPaoPlayer,
    patternScore,
    jiScores,
    gangScores,
    tingStatus,
    responsibilityJi,
    gangByOpponent,
    flowerPigPenalties
  );
  const netX = components.pattern + components.ji + components.gang;
  if (netX === 0) return null;
  const from = netX > 0 ? y : x;
  const to = netX > 0 ? x : y;
  const amount = Math.abs(netX);
  return {
    from,
    to,
    amount,
    breakdown: {
      fromJi: effectiveJiScore(from, to, jiScores, responsibilityJi),
      fromGang: gangByOpponent?.[from]?.[to] ?? gangScores[from],
      toJi: effectiveJiScore(to, from, jiScores, responsibilityJi),
      toGang: gangByOpponent?.[to]?.[from] ?? gangScores[to],
      patternPay: Math.abs(components.pattern)
    }
  };
}
function scoreForPlayer(input, playerId) {
  return typeof input === "number" ? input : input[playerId];
}
function getPairScoreComponents(x, y, huPlayerId, paymentType, dianPaoPlayer, patternScores, jiScores, gangScores, tingStatus, responsibilityJi, gangByOpponent, flowerPigPenalties = {}) {
  const xTing = tingStatus[x];
  const yTing = tingStatus[y];
  let ji = 0;
  let gang = 0;
  let pattern = 0;
  const xGang = gangByOpponent?.[x]?.[y] ?? gangScores[x];
  const yGang = gangByOpponent?.[y]?.[x] ?? gangScores[y];
  const xJi = effectiveJiScore(x, y, jiScores, responsibilityJi);
  const yJi = effectiveJiScore(y, x, jiScores, responsibilityJi);
  if (xTing && yTing) {
    ji = xJi - yJi;
    gang = xGang - yGang;
  } else if (!xTing && yTing) {
    ji = -(xJi + yJi);
    gang = -(xGang + yGang);
  } else if (xTing && !yTing) {
    ji = xJi + yJi;
    gang = xGang + yGang;
  }
  const huPlayers = huPlayerId === null ? [] : Array.isArray(huPlayerId) ? huPlayerId : [huPlayerId];
  if (huPlayers.length > 0) {
    for (const winner of huPlayers) {
      if (x === winner && isPatternPayer(y, winner, paymentType, dianPaoPlayer)) {
        pattern += scoreForPlayer(patternScores, winner);
      } else if (y === winner && isPatternPayer(x, winner, paymentType, dianPaoPlayer)) {
        pattern -= scoreForPlayer(patternScores, winner);
      }
    }
  } else if (!xTing && yTing) {
    pattern = -(flowerPigPenalties[x] ?? scoreForPlayer(patternScores, y));
  } else if (xTing && !yTing) {
    pattern = flowerPigPenalties[y] ?? scoreForPlayer(patternScores, x);
  }
  return { pattern, ji, gang };
}
function effectiveJiScore(playerId, opponentId, jiScores, responsibilityJi) {
  return jiScores[playerId] + (responsibilityJi[playerId]?.[opponentId] ?? 0);
}
function calcPlayerScoreBreakdowns(huPlayerId, paymentType, dianPaoPlayer, patternScores, jiScores, gangScores, tingStatus, responsibilityJi = {}, gangByOpponent, flowerPigPenalties = {}, activeIds = [0, 1, 2, 3]) {
  const result = {};
  for (const id of [0, 1, 2, 3]) {
    result[id] = { pattern: 0, ji: 0, gang: 0, total: 0 };
  }
  const ids = activeIds;
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const x = ids[i];
      const y = ids[j];
      const components = getPairScoreComponents(
        x,
        y,
        huPlayerId,
        paymentType,
        dianPaoPlayer,
        patternScores,
        jiScores,
        gangScores,
        tingStatus,
        responsibilityJi,
        gangByOpponent,
        flowerPigPenalties
      );
      result[x].pattern += components.pattern;
      result[x].ji += components.ji;
      result[x].gang += components.gang;
      result[y].pattern -= components.pattern;
      result[y].ji -= components.ji;
      result[y].gang -= components.gang;
    }
  }
  for (const id of ids) {
    result[id].total = result[id].pattern + result[id].ji + result[id].gang;
  }
  return result;
}
function calcTotals(pairResults) {
  const totals = { 0: 0, 1: 0, 2: 0, 3: 0 };
  for (const pr of pairResults) {
    totals[pr.from] -= pr.amount;
    totals[pr.to] += pr.amount;
  }
  return totals;
}
function fullSettlement(players, huPlayerId, paymentType, dianPaoPlayer, patterns, specialHu, jiScores, gangScores, tingStatus, metadata, scoringRules = DEFAULT_SCORING_RULES, chickenRules = DEFAULT_CHICKEN_RULES) {
  tingStatus = { ...tingStatus };
  for (const p of players) if (isFlowerPig(p)) tingStatus[p.id] = false;
  const suGuaDou = isSuGuaDou(patterns, jiScores[huPlayerId], paymentType);
  const finalPatternScore = calcPatternScore(patterns, specialHu, suGuaDou, scoringRules);
  const responsibilityJi = calcResponsibilityJiAdjustments(
    metadata?.discardRecords ?? [],
    metadata?.fanPaiJiCards ?? metadata?.fanPaiJi,
    scoringRules,
    chickenRules
  );
  const gangScoresByOpponent = calcGangScoresByOpponent(players, gangScores, scoringRules);
  const pairResults = settlePairs(
    players,
    huPlayerId,
    paymentType,
    dianPaoPlayer,
    finalPatternScore,
    jiScores,
    gangScores,
    tingStatus,
    responsibilityJi,
    gangScoresByOpponent
  );
  const patternBaseScore = calcPatternScore(patterns, [], false, scoringRules);
  const totals = calcTotals(pairResults);
  const scoreBreakdowns = calcPlayerScoreBreakdowns(
    huPlayerId,
    paymentType,
    dianPaoPlayer,
    finalPatternScore,
    jiScores,
    gangScores,
    tingStatus,
    responsibilityJi,
    gangScoresByOpponent,
    {},
    players.map((p) => p.id)
  );
  return {
    activePlayerIds: players.map((p) => p.id),
    flowerPigPlayers: players.filter((p) => isFlowerPig(p)).map((p) => p.id),
    huPlayer: huPlayerId,
    huPlayers: [huPlayerId],
    huDetails: {
      [huPlayerId]: {
        playerId: huPlayerId,
        patterns: [...patterns],
        specialHu: [...specialHu],
        patternScore: patternBaseScore,
        finalPatternScore,
        isSuGuaDou: suGuaDou,
        winningCard: metadata ? { ...metadata.winningCard } : void 0
      }
    },
    patterns,
    specialHu,
    patternScore: patternBaseScore,
    finalPatternScore,
    paymentType,
    dianPaoPlayer,
    winningCard: metadata ? { ...metadata.winningCard } : void 0,
    flippedCard: metadata?.flippedCard ? { ...metadata.flippedCard } : void 0,
    fanPaiJi: metadata?.fanPaiJi ? { ...metadata.fanPaiJi } : void 0,
    fanPaiJiCards: metadata?.fanPaiJiCards?.map((card) => ({ ...card })),
    changJiCards: [...metadata?.changJiCards ?? enabledChangJiCards(chickenRules)].map((card) => ({ ...card })),
    jinJiEnabled: metadata?.jinJiEnabled ?? chickenRules.enabled.jinJi,
    isSuGuaDou: suGuaDou,
    jiScores,
    gangScores,
    responsibilityJi,
    gangScoresByOpponent,
    tingStatus,
    pairResults,
    totals,
    scoreBreakdowns,
    playerCards: createSettlementPlayerCards(
      players,
      metadata && !metadata.isSelfDraw ? { playerId: huPlayerId, card: metadata.winningCard } : void 0,
      metadata?.fanPaiJiCards ?? metadata?.fanPaiJi,
      metadata?.discardRecords,
      metadata?.changJiCards ?? enabledChangJiCards(chickenRules),
      metadata?.chongFengJiEnabled ?? chickenRules.enabled.chongFengJi
    )
  };
}
function multiHuSettlement(players, winners, dianPaoPlayer, jiScores, gangScores, tingStatus, metadata, scoringRules = DEFAULT_SCORING_RULES, chickenRules = DEFAULT_CHICKEN_RULES) {
  tingStatus = { ...tingStatus };
  for (const p of players) if (isFlowerPig(p)) tingStatus[p.id] = false;
  if (winners.length === 0) throw new Error("\u4E00\u70AE\u591A\u54CD\u7ED3\u7B97\u81F3\u5C11\u9700\u8981\u4E00\u540D\u80E1\u724C\u8005");
  const huPlayers = winners.map((winner) => winner.playerId);
  const huDetails = {};
  const patternScores = { 0: 0, 1: 0, 2: 0, 3: 0 };
  for (const winner of winners) {
    const patternScore = calcPatternScore(winner.patterns, [], false, scoringRules);
    const suGuaDou = isSuGuaDou(winner.patterns, jiScores[winner.playerId], "dianpao");
    const finalPatternScore = calcPatternScore(
      winner.patterns,
      winner.specialHu,
      suGuaDou,
      scoringRules
    );
    patternScores[winner.playerId] = finalPatternScore;
    huDetails[winner.playerId] = {
      playerId: winner.playerId,
      patterns: [...winner.patterns],
      specialHu: [...winner.specialHu],
      patternScore,
      finalPatternScore,
      isSuGuaDou: suGuaDou,
      winningCard: { ...metadata.winningCard }
    };
  }
  const responsibilityJi = calcResponsibilityJiAdjustments(
    metadata.discardRecords ?? [],
    metadata.fanPaiJiCards ?? metadata.fanPaiJi,
    scoringRules,
    chickenRules
  );
  const gangScoresByOpponent = calcGangScoresByOpponent(players, gangScores, scoringRules);
  const pairResults = settlePairs(
    players,
    huPlayers,
    "dianpao",
    dianPaoPlayer,
    patternScores,
    jiScores,
    gangScores,
    tingStatus,
    responsibilityJi,
    gangScoresByOpponent
  );
  const totals = calcTotals(pairResults);
  const scoreBreakdowns = calcPlayerScoreBreakdowns(
    huPlayers,
    "dianpao",
    dianPaoPlayer,
    patternScores,
    jiScores,
    gangScores,
    tingStatus,
    responsibilityJi,
    gangScoresByOpponent,
    {},
    players.map((p) => p.id)
  );
  const primary = huDetails[huPlayers[0]];
  return {
    activePlayerIds: players.map((p) => p.id),
    flowerPigPlayers: players.filter((p) => isFlowerPig(p)).map((p) => p.id),
    huPlayer: primary.playerId,
    huPlayers,
    huDetails,
    patterns: primary.patterns,
    specialHu: primary.specialHu,
    patternScore: primary.patternScore,
    finalPatternScore: primary.finalPatternScore,
    paymentType: "dianpao",
    dianPaoPlayer,
    winningCard: { ...metadata.winningCard },
    flippedCard: metadata.flippedCard ? { ...metadata.flippedCard } : void 0,
    fanPaiJi: metadata.fanPaiJi ? { ...metadata.fanPaiJi } : void 0,
    fanPaiJiCards: metadata.fanPaiJiCards?.map((card) => ({ ...card })),
    changJiCards: [...metadata.changJiCards ?? enabledChangJiCards(chickenRules)].map((card) => ({ ...card })),
    jinJiEnabled: metadata.jinJiEnabled ?? chickenRules.enabled.jinJi,
    isSuGuaDou: primary.isSuGuaDou,
    jiScores,
    gangScores,
    responsibilityJi,
    gangScoresByOpponent,
    tingStatus,
    pairResults,
    totals,
    scoreBreakdowns,
    playerCards: createSettlementPlayerCards(
      players,
      huPlayers.map((playerId) => ({ playerId, card: metadata.winningCard })),
      metadata.fanPaiJiCards ?? metadata.fanPaiJi,
      metadata.discardRecords,
      metadata.changJiCards ?? enabledChangJiCards(chickenRules),
      metadata.chongFengJiEnabled ?? chickenRules.enabled.chongFengJi
    )
  };
}
function liujuSettlement(players, tingStatus, discardRecords = [], scoringRules = DEFAULT_SCORING_RULES, chickenRules = DEFAULT_CHICKEN_RULES) {
  tingStatus = { ...tingStatus };
  const penalties = {};
  for (const player of players) if (isFlowerPig(player)) {
    tingStatus[player.id] = false;
    penalties[player.id] = calcPatternScore(["tian_hu"], [], false, scoringRules);
  }
  const jiScores = { 0: 0, 1: 0, 2: 0, 3: 0 };
  const gangScores = { 0: 0, 1: 0, 2: 0, 3: 0 };
  const liujuPatternScores = {};
  for (const { id } of players) {
    liujuPatternScores[id] = tingStatus[id] ? Math.max(0, ...getPlayerTingCards(players[id], scoringRules).map(
      (card) => calcPatternScore(getPlayerPatterns(players[id], card, { scoringRules }), [], false, scoringRules)
    )) : 0;
  }
  const pairResults = settlePairs(
    players,
    null,
    // 流局无胡牌者
    "liuju",
    void 0,
    liujuPatternScores,
    jiScores,
    gangScores,
    tingStatus,
    {},
    void 0,
    penalties
  );
  const totals = calcTotals(pairResults);
  const scoreBreakdowns = calcPlayerScoreBreakdowns(
    null,
    "liuju",
    void 0,
    liujuPatternScores,
    jiScores,
    gangScores,
    tingStatus,
    {},
    void 0,
    penalties,
    players.map((p) => p.id)
  );
  return {
    activePlayerIds: players.map((p) => p.id),
    flowerPigPlayers: players.filter((p) => isFlowerPig(p)).map((p) => p.id),
    huPlayer: null,
    huPlayers: [],
    huDetails: {},
    patterns: [],
    specialHu: [],
    patternScore: 0,
    finalPatternScore: 0,
    paymentType: "liuju",
    dianPaoPlayer: void 0,
    isSuGuaDou: false,
    jiScores,
    gangScores,
    liujuPatternScores,
    flowerPigPenalty: calcPatternScore(["tian_hu"], [], false, scoringRules),
    tingStatus,
    pairResults,
    totals,
    scoreBreakdowns,
    changJiCards: enabledChangJiCards(chickenRules).map((card) => ({ ...card })),
    jinJiEnabled: chickenRules.enabled.jinJi,
    fanPaiJiCards: [],
    playerCards: createSettlementPlayerCards(
      players,
      void 0,
      void 0,
      discardRecords,
      enabledChangJiCards(chickenRules),
      chickenRules.enabled.chongFengJi
    )
  };
}

// Engine/core/fsm.ts
function nextPlayer(current, ids = [0, 1, 2, 3]) {
  return ids[(ids.indexOf(current) + 1) % ids.length];
}

// Engine/types/snapshot.ts
var DECISION_SNAPSHOT_VERSION = 2;
var EXCHANGE_SNAPSHOT_VERSION = 3;

// Engine/snapshot.ts
function cloneCard(card) {
  return { ...card };
}
function cloneCards(cards) {
  return cards.map(cloneCard);
}
function cloneGangArea(entries) {
  return entries.map((entry) => ({
    type: entry.type,
    cards: cloneCards(entry.cards),
    ...entry.fromPlayer !== void 0 ? { fromPlayer: entry.fromPlayer } : {}
  }));
}
function snapshotPlayer(player) {
  return {
    id: player.id,
    hand: cloneCards(player.hand),
    pengArea: cloneCards(player.pengArea),
    gangArea: cloneGangArea(player.gangArea),
    isBaoTing: player.isBaoTing,
    hasBaoTing: player.hasBaoTing,
    hasTongXingZheng: player.gangArea.length > 0
  };
}
function snapshotOpponent(player) {
  return {
    id: player.id,
    handCount: player.hand.length,
    pengArea: cloneCards(player.pengArea),
    gangArea: cloneGangArea(player.gangArea),
    isBaoTing: player.isBaoTing,
    hasBaoTing: player.hasBaoTing,
    hasTongXingZheng: player.gangArea.length > 0
  };
}
function createDecisionContext(context) {
  const { table } = context;
  if (table.currentPhase === "exchange") return { kind: "opening_exchange" };
  if (table.currentPhase === "response") {
    if (!table.lastDiscard) {
      throw new Error("\u54CD\u5E94\u9636\u6BB5\u7F3A\u5C11\u5F85\u54CD\u5E94\u5F03\u724C\uFF0C\u65E0\u6CD5\u751F\u6210\u51B3\u7B56\u5FEB\u7167");
    }
    return {
      kind: "discard_response",
      discard: {
        playerId: table.currentPlayer,
        card: cloneCard(table.lastDiscard)
      }
    };
  }
  return {
    kind: "self_turn",
    drawnCard: table.lastDrawn ? cloneCard(table.lastDrawn) : null
  };
}
function snapshotAction(action, context) {
  switch (action.type) {
    case "exchange":
      return { type: "exchange", cards: cloneCards(action.cards) };
    case "discard":
      return { type: "discard", card: cloneCard(action.card) };
    case "peng": {
      const respondingTo = responseReference(context);
      return {
        type: "peng",
        discard: cloneCard(respondingTo.card),
        respondingTo
      };
    }
    case "ming_gang": {
      const respondingTo = responseReference(context);
      return {
        type: "ming_gang",
        discard: cloneCard(respondingTo.card),
        respondingTo
      };
    }
    case "an_gang":
      return {
        type: "an_gang",
        cards: action.cards.map(cloneCard)
      };
    case "bu_gang":
      return { type: "bu_gang", card: cloneCard(action.card) };
    case "hu":
      if (context.kind === "discard_response") {
        return {
          type: "hu",
          card: cloneCard(context.discard.card),
          source: "discard",
          fromPlayer: context.discard.playerId
        };
      }
      if (context.kind !== "self_turn" || !context.drawnCard) {
        throw new Error("\u81EA\u6478\u80E1\u52A8\u4F5C\u7F3A\u5C11\u521A\u6478\u5230\u7684\u724C\uFF0C\u65E0\u6CD5\u751F\u6210\u51B3\u7B56\u5FEB\u7167");
      }
      return {
        type: "hu",
        card: cloneCard(context.drawnCard),
        source: "self_draw"
      };
    case "bao_ting":
      return { type: "bao_ting", card: cloneCard(action.card) };
    case "pass":
      return { type: "pass" };
  }
}
function responseReference(context) {
  if (context.kind !== "discard_response") {
    throw new Error("\u78B0\u6216\u660E\u6760\u52A8\u4F5C\u53EA\u80FD\u51FA\u73B0\u5728\u5F03\u724C\u54CD\u5E94\u9636\u6BB5");
  }
  return {
    playerId: context.discard.playerId,
    card: cloneCard(context.discard.card)
  };
}
function createDecisionSnapshot(context, playerId, available, decisionId, enabledPatterns) {
  const phase = context.table.currentPhase;
  if (phase !== "discard" && phase !== "response" && phase !== "exchange") {
    throw new Error(`\u9636\u6BB5 ${phase} \u4E0D\u4F1A\u8BF7\u6C42\u73A9\u5BB6\u51B3\u7B56`);
  }
  const self = context.players.find((player) => player.id === playerId);
  if (!self) {
    throw new Error(`\u627E\u4E0D\u5230\u73A9\u5BB6 ${playerId}`);
  }
  const decisionContext = createDecisionContext(context);
  const discardsByPlayer = { 0: [], 1: [], 2: [], 3: [] };
  for (const player of context.players) {
    discardsByPlayer[player.id] = cloneCards(player.discardHistory);
  }
  return {
    gameRules: context.table.gameRules,
    snapshotVersion: phase === "exchange" ? EXCHANGE_SNAPSHOT_VERSION : DECISION_SNAPSHOT_VERSION,
    ...phase === "exchange" && context.table.openingExchange ? { openingExchange: { ...context.table.openingExchange.rules } } : {},
    decisionId,
    playerId,
    dealer: context.table.dealer,
    currentPlayer: context.table.currentPlayer,
    phase,
    turnCount: context.table.turnCount,
    wallRemaining: context.table.wall.length,
    ...enabledPatterns ? { enabledPatterns: { ...enabledPatterns } } : {},
    self: snapshotPlayer(self),
    opponents: context.players.filter((player) => player.id !== playerId).map((player) => snapshotOpponent(player)),
    discardsByPlayer,
    decisionContext,
    availableActions: available.map((action) => snapshotAction(action, decisionContext))
  };
}

// Engine/agent/missingSuit.ts
function preferMissingSuitActions(snapshot, options, actionFor) {
  if (!snapshot.gameRules?.missingSuit || snapshot.gameRules.allowedSuits.length < 3 || snapshot.phase === "exchange") return options;
  const player = { ...snapshot.self, gameRules: snapshot.gameRules, discardHistory: [], isTing: false };
  const distance = missingSuitDistance(player);
  const withDistance = options.map((option) => {
    const action = actionFor(option);
    if (action.type !== "discard" && action.type !== "bao_ting") return { option, action };
    const index = player.hand.findIndex((card) => cardEq(card, action.card));
    const hand = player.hand.filter((_, i) => i !== index);
    return { option, action, afterDiscard: missingSuitDistance({ ...player, hand }) };
  });
  const bestDiscard = Math.min(...withDistance.map(({ afterDiscard }) => afterDiscard ?? Infinity));
  const preferred = withDistance.filter(({ action, afterDiscard }) => {
    if (afterDiscard !== void 0) return afterDiscard === bestDiscard;
    if (action.type === "hu" || action.type === "pass") return true;
    const card = action.type === "peng" || action.type === "ming_gang" ? action.discard : action.type === "an_gang" ? action.cards[0] : action.type === "bu_gang" ? action.card : null;
    if (!card) return true;
    const afterLock = missingSuitDistance({ ...player, pengArea: [...player.pengArea, card] });
    if (afterLock > distance) return false;
    if (distance > 0 && action.type !== "peng" && snapshot.wallRemaining <= 1) return false;
    return true;
  }).map(({ option }) => option);
  return preferred.length ? preferred : options;
}

// Engine/agent/features.ts
var UNIQUE_TILES = allCards().filter((card, index, cards) => cards.findIndex((candidate) => cardEq(candidate, card)) === index);
function fixedMeldCount2(snapshot) {
  return Math.floor(snapshot.self.pengArea.length / 3) + snapshot.self.gangArea.length;
}
function removeOne(cards, target) {
  const index = cards.findIndex((card) => cardEq(card, target));
  if (index < 0) return null;
  return [...cards.slice(0, index), ...cards.slice(index + 1)];
}
function allVisibleCards(snapshot) {
  return [
    ...snapshot.self.hand,
    ...snapshot.self.pengArea,
    ...snapshot.self.gangArea.flatMap((entry) => entry.cards),
    ...Object.values(snapshot.discardsByPlayer).flat(),
    ...snapshot.opponents.flatMap((player) => [
      ...player.pengArea,
      ...player.gangArea.flatMap((entry) => entry.cards)
    ])
  ];
}
function remainingCount(card, visibleCounts) {
  return Math.max(0, 4 - (visibleCounts.get(cardKey(card)) ?? 0));
}
function waitMetrics(hand, meldCount, visibleCounts, extraWait = null, snapshot) {
  let waits = getTingCards(hand, meldCount);
  if (extraWait && !waits.some((card) => cardEq(card, extraWait))) waits.push(extraWait);
  if (snapshot) {
    const player = { ...snapshot.self, hand, discardHistory: [], isTing: false, gameRules: snapshot.gameRules };
    waits = waits.filter((c) => isAllowedCard(player, c) && !isFlowerPig(player, c));
  }
  return {
    kinds: waits.length,
    remaining: waits.reduce(
      (total, card) => total + remainingCount(card, visibleCounts),
      0
    )
  };
}
function standardShanten(cards, meldCount) {
  const counts = Array.from({ length: 27 }, () => 0);
  for (const card of cards) {
    const suitOffset = card.suit === "wan" ? 0 : card.suit === "tiao" ? 9 : 18;
    counts[suitOffset + card.rank - 1] += 1;
  }
  let best = 8;
  const search = (index, melds, pairs, taatsu) => {
    while (index < counts.length && counts[index] === 0) index += 1;
    if (index >= counts.length) {
      const totalMelds = Math.min(4, meldCount + melds);
      const usableTaatsu = Math.min(taatsu, 4 - totalMelds);
      best = Math.min(best, 8 - totalMelds * 2 - usableTaatsu - Math.min(1, pairs));
      return;
    }
    if (meldCount + melds > 4 || taatsu > 4) return;
    if (counts[index] >= 3) {
      counts[index] -= 3;
      search(index, melds + 1, pairs, taatsu);
      counts[index] += 3;
    }
    const rank = index % 9;
    if (rank <= 6 && counts[index + 1] > 0 && counts[index + 2] > 0) {
      counts[index] -= 1;
      counts[index + 1] -= 1;
      counts[index + 2] -= 1;
      search(index, melds + 1, pairs, taatsu);
      counts[index] += 1;
      counts[index + 1] += 1;
      counts[index + 2] += 1;
    }
    if (counts[index] >= 2) {
      counts[index] -= 2;
      search(index, melds, pairs + 1, taatsu);
      search(index, melds, pairs, taatsu + 1);
      counts[index] += 2;
    }
    if (rank <= 7 && counts[index + 1] > 0) {
      counts[index] -= 1;
      counts[index + 1] -= 1;
      search(index, melds, pairs, taatsu + 1);
      counts[index] += 1;
      counts[index + 1] += 1;
    }
    if (rank <= 6 && counts[index + 2] > 0) {
      counts[index] -= 1;
      counts[index + 2] -= 1;
      search(index, melds, pairs, taatsu + 1);
      counts[index] += 1;
      counts[index + 2] += 1;
    }
    counts[index] -= 1;
    search(index, melds, pairs, taatsu);
    counts[index] += 1;
  };
  search(0, 0, 0, 0);
  return best;
}
function sevenPairsShanten(cards, meldCount) {
  if (meldCount > 0) return 8;
  const counts = cardsToCountMap(cards);
  const pairs = [...counts.values()].filter((count) => count >= 2).length;
  const distinct = counts.size;
  return 6 - pairs + Math.max(0, 7 - distinct);
}
function calculateShanten(cards, meldCount) {
  return Math.max(-1, Math.min(
    standardShanten(cards, meldCount),
    sevenPairsShanten(cards, meldCount)
  ));
}
function calculateUkeireMetrics(hand, meldCount, shanten, visibleCounts) {
  let kinds = 0;
  let remaining = 0;
  for (const draw2 of UNIQUE_TILES) {
    const left = remainingCount(draw2, visibleCounts);
    if (left <= 0) continue;
    const improves = calculateShanten([...hand, draw2], meldCount) < shanten;
    if (improves) {
      kinds += 1;
      remaining += left;
    }
  }
  return { kinds, remaining };
}
function valuePotential(snapshot, concealed) {
  const allOwned = [
    ...concealed,
    ...snapshot.self.pengArea,
    ...snapshot.self.gangArea.flatMap((entry) => entry.cards)
  ];
  const counts = cardsToCountMap(concealed);
  const pairs = [...counts.values()].filter((count) => count >= 2).length;
  const triplets = [...counts.values()].filter((count) => count >= 3).length;
  const suits = /* @__PURE__ */ new Map();
  for (const card of allOwned) suits.set(card.suit, (suits.get(card.suit) ?? 0) + 1);
  const flushRatio = allOwned.length === 0 ? 0 : Math.max(...suits.values()) / allOwned.length;
  const chickenCount = allOwned.filter((card) => isChangJi(card)).length;
  return Math.min(1, flushRatio * 0.35 + pairs / 7 * 0.25 + triplets / 4 * 0.25 + chickenCount / 4 * 0.15);
}
function opponentPressure(snapshot) {
  const declared = snapshot.opponents.filter((player) => player.isBaoTing).length;
  const exposed = snapshot.opponents.reduce(
    (total, player) => total + Math.floor(player.pengArea.length / 3) + player.gangArea.length,
    0
  );
  const lateGame = Math.max(0, 1 - snapshot.wallRemaining / 68);
  return Math.min(1, declared * 0.3 + exposed * 0.05 + lateGame * 0.35);
}
function hasChickenBeenDiscarded(context, card) {
  return context.discardedChickenKeys.has(cardKey(card));
}
function createCandidateFeatureContext(snapshot) {
  return {
    meldCount: fixedMeldCount2(snapshot),
    visibleCounts: cardsToCountMap([...allVisibleCards(snapshot), ...allCards().filter((c) => snapshot.gameRules && !snapshot.gameRules.allowedSuits.includes(c.suit))]),
    pressure: opponentPressure(snapshot),
    earlyFactor: Math.max(0, Math.min(1, snapshot.wallRemaining / 68)),
    discardedChickenKeys: new Set(
      Object.values(snapshot.discardsByPlayer).flat().filter((card) => isChangJi(card)).map(cardKey)
    )
  };
}
function emptyFeatures(snapshot, action, context) {
  const { pressure } = context;
  const commitment = action.type === "peng" ? 0.45 : action.type === "ming_gang" || action.type === "an_gang" || action.type === "bu_gang" ? 0.7 : action.type === "bao_ting" ? 0.55 : 0;
  const variance = action.type.includes("gang") ? 0.85 : action.type === "peng" ? 0.45 : action.type === "pass" ? 0.05 : 0.2;
  return {
    winNow: action.type === "hu",
    shantenAfter: null,
    isTingAfter: null,
    ukeireKinds: null,
    ukeireRemaining: null,
    waitKindsAfter: null,
    waitRemainingAfter: null,
    handValuePotential: valuePotential(snapshot, snapshot.self.hand),
    wouldChargeChicken: false,
    earlyChargeChickenValue: 0,
    tileRisk: pressure,
    opponentPressure: pressure,
    commitmentCost: commitment,
    variance
  };
}
function extractCandidateFeatures(snapshot, action, context = createCandidateFeatureContext(snapshot)) {
  const base = emptyFeatures(snapshot, action, context);
  if (action.type !== "discard" && action.type !== "bao_ting") return base;
  const afterDiscard = removeOne(snapshot.self.hand, action.card);
  if (!afterDiscard) return base;
  const { earlyFactor, meldCount, pressure, visibleCounts } = context;
  const calculatedShanten = calculateShanten(afterDiscard, meldCount);
  const diLongWait = getDiLongWaitCard({
    ...snapshot.self,
    hand: afterDiscard,
    discardHistory: [],
    isTing: false
  }, { enabledPatterns: snapshot.enabledPatterns ?? { diLong: false } });
  const waits = calculatedShanten <= 0 || diLongWait ? waitMetrics(afterDiscard, meldCount, visibleCounts, diLongWait, snapshot) : { kinds: 0, remaining: 0 };
  const isTingAfter = waits.kinds > 0;
  const shantenAfter = isTingAfter ? 0 : Math.max(calculatedShanten, missingSuitDistance({ ...snapshot.self, hand: afterDiscard, discardHistory: [], isTing: false, gameRules: snapshot.gameRules }));
  const ukeire = isTingAfter ? waits : calculateUkeireMetrics(afterDiscard, meldCount, Math.max(0, calculatedShanten), visibleCounts);
  const wouldChargeChicken = isChangJi(action.card) && !hasChickenBeenDiscarded(context, action.card);
  return {
    ...base,
    shantenAfter,
    isTingAfter,
    ukeireKinds: ukeire.kinds,
    ukeireRemaining: ukeire.remaining,
    waitKindsAfter: isTingAfter ? waits.kinds : 0,
    waitRemainingAfter: isTingAfter ? waits.remaining : 0,
    handValuePotential: valuePotential(snapshot, afterDiscard),
    wouldChargeChicken,
    earlyChargeChickenValue: wouldChargeChicken ? Math.max(-1, Math.min(1, earlyFactor * 0.8 - pressure * 0.5)) : 0,
    tileRisk: Math.min(1, pressure + (wouldChargeChicken ? 0.25 : 0)),
    variance: wouldChargeChicken ? 0.8 : 0.2
  };
}

// Engine/agent/exchange.ts
var exchangeKey = (cards) => cardSort([...cards]).map(cardKey).join(",");
var remove = (hand, selected) => {
  const counts = cardsToCountMap([...selected]);
  return hand.filter((c) => {
    const key = cardKey(c), n = counts.get(key) ?? 0;
    if (n) {
      counts.set(key, n - 1);
      return false;
    }
    return true;
  });
};
function structure(hand, route) {
  const counts = cardsToCountMap([...hand]);
  let score2 = 0;
  for (const [key, n] of counts) {
    score2 += n >= 3 ? 10 : n === 2 ? route === "pairs" ? 12 : 6 : 0;
    if (route === "speed") {
      const c = hand.find((c2) => cardKey(c2) === key);
      for (const d of [1, 2]) if (c.rank + d <= 9 && counts.has(cardKey({ ...c, rank: c.rank + d }))) score2 += d === 1 ? 3 : 1;
    }
  }
  if (!["speed", "pairs"].includes(route)) score2 += hand.filter((c) => c.suit === route).length * 9;
  return score2;
}
function exchangeCandidates(snapshot) {
  const rules = snapshot.openingExchange;
  if (!rules) return [];
  const hand = cardSort(snapshot.self.hand), min = rules.mode === "equal" ? rules.count : 0, max = rules.mode === "equal" ? rules.count : Math.min(rules.maxCount, hand.length);
  const routes = ["speed", "pairs", "wan", "tiao", "tong"];
  const best = /* @__PURE__ */ new Map();
  const preferMissing = snapshot.gameRules?.missingSuit && snapshot.gameRules.allowedSuits.length === 3;
  const seen = /* @__PURE__ */ new Set();
  for (let mask = 0; mask < 2 ** hand.length; mask++) {
    const cards = hand.filter((_, i) => mask & 1 << i);
    if (cards.length < min || cards.length > max || validateExchangeCards(hand, cards, rules)) continue;
    const fingerprint = exchangeKey(cards);
    if (seen.has(fingerprint)) continue;
    seen.add(fingerprint);
    const kept = remove(hand, cards);
    for (const route of routes) {
      const key = `${cards.length}:${route}`, score2 = structure(kept, route);
      if (!best.has(key) || score2 > best.get(key).score) best.set(key, { cards, score: score2 });
    }
    if (preferMissing) for (const suit of snapshot.gameRules.allowedSuits) {
      const key = `${cards.length}:remove-${suit}`;
      const score2 = structure(kept, "speed") - 1e3 * kept.filter((c) => c.suit === suit).length;
      if (!best.has(key) || score2 > best.get(key).score) best.set(key, { cards, score: score2 });
    }
  }
  const unique = /* @__PURE__ */ new Map();
  for (const { cards } of best.values()) unique.set(exchangeKey(cards), { type: "exchange", cards });
  if (!unique.size) {
    const cards = defaultExchangeCards(hand, rules);
    unique.set(exchangeKey(cards), { type: "exchange", cards });
  }
  return [...unique.values()];
}
function donorPacket(pool, n, rules) {
  const donor = pool.slice(0, 13);
  const groups = rules.sameSuit ? ["wan", "tiao", "tong"].map((s) => donor.filter((c) => c.suit === s)) : [donor];
  const options = groups.filter((g) => g.length >= n).map((g) => [...g].sort((a, b) => structure(remove(donor, [b]), "speed") - structure(remove(donor, [a]), "speed")).slice(0, n));
  options.sort((a, b) => structure(remove(donor, b), "speed") - structure(remove(donor, a), "speed"));
  return options[0] ?? pool.slice(0, n);
}
function chooseExchange(snapshot, profile, choices = exchangeCandidates(snapshot)) {
  if (!snapshot.openingExchange || !choices.length) throw new Error("\u7F3A\u5C11\u6362\u724C\u89C4\u5219\u6216\u5408\u6CD5\u5019\u9009");
  const unseen = remove(allCards().filter((c) => !snapshot.gameRules || snapshot.gameRules.allowedSuits.includes(c.suit)), snapshot.self.hand);
  let seed = 2166136261;
  for (const c of `${exchangeKey(snapshot.self.hand)}:${JSON.stringify(snapshot.openingExchange)}`) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
  const random = createSeededRandom(seed);
  const samples = Array.from({ length: 16 }, () => shuffle(unseen, random));
  const cache = /* @__PURE__ */ new Map();
  const balancedWeight = profile === "balanced" ? Math.max(0, Math.min(0.65, (4 - calculateShanten(snapshot.self.hand, 0)) * 0.2)) : 0;
  const routeWeight = profile === "high_variance" ? 1 : balancedWeight;
  const utility = (hand) => {
    const key = exchangeKey(hand);
    const found = cache.get(key);
    if (found) return found;
    const shanten = calculateShanten(hand, 0), counts = [...cardsToCountMap(hand).values()];
    const pairs = counts.reduce((sum, n) => sum + Math.floor(n / 2), 0);
    const pungs = counts.filter((n) => n >= 3).length;
    const flush = Math.max(...["wan", "tiao", "tong"].map((s) => hand.filter((c) => c.suit === s).length)) / hand.length;
    const bigRoute = Math.max(Math.pow(flush, 3) * 7500, Math.pow(pairs / 7, 2) * 7500, pungs * 1500 + pairs * 250);
    const missing = missingSuitDistance({
      ...snapshot.self,
      hand,
      gameRules: snapshot.gameRules,
      discardHistory: [],
      isTing: false
    });
    const missingSuitPenalty = missing > 0 ? 1800 + 2200 * missing : 0;
    const value = -missingSuitPenalty - shanten * (5e3 - 3400 * routeWeight) + (shanten === 0 ? 1600 : shanten < 0 ? 2e4 : 0) + structure(hand, "speed") * 12 + bigRoute * routeWeight;
    const result = { value, shanten };
    cache.set(key, result);
    return result;
  };
  const base = utility(snapshot.self.hand);
  const ranked = choices.map((action) => {
    const kept = remove(snapshot.self.hand, action.cards);
    const outcomes = samples.map((sample) => utility([...kept, ...snapshot.openingExchange.source === "players" ? donorPacket(sample, action.cards.length, snapshot.openingExchange) : sample.slice(0, action.cards.length)]));
    const mean2 = outcomes.reduce((n, o) => n + o.value, 0) / outcomes.length;
    const downside = outcomes.reduce((n, o) => n + Math.max(0, base.value - o.value), 0) / outcomes.length;
    const worsening = outcomes.filter((o) => o.shanten > base.shanten + 1).length / outcomes.length;
    const score2 = mean2 - (0.65 - 0.53 * routeWeight) * downside - worsening * 2500;
    return { action, score: score2, meanShanten: outcomes.reduce((n, o) => n + o.shanten, 0) / outcomes.length };
  }).sort((a, b) => b.score - a.score || a.action.cards.length - b.action.cards.length || exchangeKey(a.action.cards).localeCompare(exchangeKey(b.action.cards)));
  const best = ranked[0];
  return { action: best.action, rationale: `${profile === "high_variance" ? "\u8D4C\u72D7V2\uFF1A\u4FDD\u7559\u5927\u724C\u8DEF\u7EBF" : profile === "balanced" ? "\u5747\u8861\uFF1A\u6309\u8D77\u624B\u8DDD\u79BB\u6743\u8861\u901F\u5EA6\u4E0E\u724C\u578B" : "\u4FDD\u5B88V3\uFF1A\u4F18\u5148\u8FDB\u5EA6\u5E76\u63A7\u5236\u9000\u6B65"}\uFF1B\u6362${best.action.cards.length}\u5F20\uFF0C${base.shanten}\u5411\u542C\u2192\u91C7\u6837\u5747\u503C${best.meanShanten.toFixed(2)}\uFF1B16\u7EC4\u516C\u5E73\u4FE1\u606F\u6837\u672C\uFF08\u975E\u771F\u5B9E\u80DC\u7387\uFF09\u3002` };
}

// Engine/engine.ts
var EventBus = class {
  listeners = /* @__PURE__ */ new Map();
  on(event, listener) {
    const list = this.listeners.get(event) ?? [];
    list.push(listener);
    this.listeners.set(event, list);
  }
  emit(event, ...args) {
    const list = this.listeners.get(event);
    if (list) {
      for (const fn of list) {
        fn(...args);
      }
    }
  }
};
var RandomAI = class {
  onActionRequest(snapshot) {
    if (snapshot.phase === "exchange") {
      return snapshot.gameRules?.missingSuit && snapshot.gameRules.allowedSuits.length === 3 ? chooseExchange(snapshot, "conservative").action : snapshot.availableActions[0];
    }
    const available = preferMissingSuitActions(snapshot, snapshot.availableActions, (action) => action);
    const hu = available.find((a) => a.type === "hu");
    if (hu) return hu;
    const gang = available.find((a) => a.type === "an_gang" || a.type === "bu_gang");
    if (gang) return gang;
    const peng = available.find((a) => a.type === "peng");
    if (peng) return peng;
    const mingGang = available.find((a) => a.type === "ming_gang");
    if (mingGang) return mingGang;
    const pass = available.find((a) => a.type === "pass");
    if (pass) return pass;
    const discards = available.filter((a) => a.type === "discard");
    if (discards.length > 0) {
      return discards[Math.floor(Math.random() * discards.length)];
    }
    return { type: "pass" };
  }
};
var GameEngine = class extends EventBus {
  gameRules;
  activePlayerIds;
  openingExchange;
  exchangeSubmissions = /* @__PURE__ */ new Map();
  exchangeDirection = 1;
  scoringRules;
  chickenRules;
  /** 每位玩家本局实际取得新牌的次数；庄家开局多发的一张视为第一次摸牌。 */
  drawCounts = { 0: 0, 1: 0, 2: 0, 3: 0 };
  players = [];
  table;
  aiControllers = /* @__PURE__ */ new Map();
  responseActions = /* @__PURE__ */ new Map();
  responseOptions = /* @__PURE__ */ new Map();
  pendingResponsePlayers = /* @__PURE__ */ new Set();
  responseStage = null;
  gameOver = false;
  /** 正在处理杠后补摸牌的玩家；该玩家完成本次出牌后清除。 */
  gangReplacementPlayer;
  decisionCounter = 0;
  events = {};
  constructor(options = {}) {
    super();
    this.gameRules = validateGameRules(options.gameRules);
    this.activePlayerIds = activePlayerIds(this.gameRules);
    this.openingExchange = validateOpeningExchange(options.openingExchange);
    validateGameExchange(this.gameRules, this.openingExchange);
    this.scoringRules = createScoringRules(options.scoringRules);
    this.chickenRules = createChickenRules(options.chickenRules);
    this.chickenRules = { ...this.chickenRules, changJiCards: this.chickenRules.changJiCards.filter((c) => this.gameRules.allowedSuits.includes(c.suit)) };
  }
  /** 返回当前牌局实际使用的只读计分规则。 */
  getScoringRules() {
    return this.scoringRules;
  }
  /** 返回当前牌局实际使用的只读鸡牌规则。 */
  getChickenRules() {
    return this.chickenRules;
  }
  /** 获取当前游戏上下文 */
  getContext() {
    return {
      players: this.players,
      table: this.table
    };
  }
  /** 获取玩家状态 */
  getPlayer(id) {
    return this.players[id];
  }
  /**
   * 单机调试：把手牌中的一张牌与牌墙正常摸牌方向最靠前的目标牌对调。
   * 该能力不属于游戏 Action，也不会通过联机协议暴露。
   */
  debugSwapHandCard(playerId, handCard, targetCard, selectedIsLastDrawn = false) {
    if (this.gameOver) return { accepted: false, reason: "game_over" };
    if (this.table.currentPhase !== "discard") return { accepted: false, reason: "invalid_phase" };
    if (this.table.currentPlayer !== playerId) return { accepted: false, reason: "wrong_player" };
    const player = this.players[playerId];
    const handIndex = player.hand.findIndex((card) => cardEq(card, handCard));
    if (handIndex < 0) {
      return { accepted: false, reason: "illegal_action", message: "\u624B\u724C\u4E2D\u4E0D\u5B58\u5728\u8981\u66FF\u6362\u7684\u724C" };
    }
    let wallIndex = -1;
    for (let index = this.table.wall.length - 1; index >= 0; index -= 1) {
      if (cardEq(this.table.wall[index], targetCard)) {
        wallIndex = index;
        break;
      }
    }
    if (wallIndex < 0) {
      return { accepted: false, reason: "illegal_action", message: "\u724C\u5899\u4E2D\u6CA1\u6709\u8FD9\u5F20\u724C" };
    }
    const replacedCard = { ...player.hand[handIndex] };
    player.hand[handIndex] = { ...this.table.wall[wallIndex] };
    this.table.wall[wallIndex] = replacedCard;
    player.hand = cardSort(player.hand);
    if (this.table.lastDrawn && cardEq(this.table.lastDrawn, replacedCard)) {
      const stillHasLastDrawn = player.hand.some((card) => cardEq(card, this.table.lastDrawn));
      if (selectedIsLastDrawn || !stillHasLastDrawn) this.table.lastDrawn = { ...targetCard };
    }
    this.askAction(playerId);
    return { accepted: true };
  }
  /** 设置 AI 控制器 */
  setAI(id, ai) {
    this.aiControllers.set(id, ai);
  }
  start(dealerOrOptions) {
    this.players = this.activePlayerIds.map((id) => ({ ...createPlayer(id), gameRules: this.gameRules }));
    const options = typeof dealerOrOptions === "object" ? dealerOrOptions : void 0;
    const count = this.activePlayerIds.length;
    const humanSeat = Math.min(options?.humanSeat ?? 1, count);
    const seed = options?.seed === void 0 ? Math.floor(Math.random() * 4294967296) >>> 0 : options.seed >>> 0;
    const random = createSeededRandom(seed);
    const fixedDealer = typeof dealerOrOptions === "number" ? dealerOrOptions : options?.dealer;
    const dealerSeat = fixedDealer === void 0 ? Math.floor(random() * count) + 1 : (humanSeat - 1 + fixedDealer) % count + 1;
    const d = fixedDealer ?? (dealerSeat - humanSeat + count) % count;
    if (!this.activePlayerIds.includes(d)) throw new Error("\u5E84\u5BB6\u4E0D\u5728\u672C\u5C40\u5EA7\u4F4D\u4E2D");
    const wall = options?.wall && isCompleteWall(options.wall, this.gameRules.allowedSuits) ? options.wall.map((card) => ({ ...card })) : createWall(allCards().filter((c) => this.gameRules.allowedSuits.includes(c.suit)), random);
    const { hands, remaining, steps } = deal(wall, d, this.activePlayerIds);
    for (const id of this.activePlayerIds) {
      this.players[id].hand = hands[id].map((card) => ({ ...card }));
    }
    this.table = {
      gameRules: this.gameRules,
      wall: remaining,
      discardZone: [],
      discardRecords: [],
      currentPhase: "deal",
      currentPlayer: d,
      dealer: d,
      turnCount: 0,
      lastDiscard: void 0,
      lastDiscardIsGangShangPao: false,
      // 发牌流程最后单独给庄家的那张牌，就是庄家的第一次摸牌。
      lastDrawn: steps.at(-1)?.cards[0] ? { ...steps.at(-1).cards[0] } : void 0,
      tongXingZheng: /* @__PURE__ */ new Set()
    };
    this.gameOver = false;
    this.clearResponseState();
    this.gangReplacementPlayer = void 0;
    this.decisionCounter = 0;
    this.events = {};
    this.drawCounts = { 0: 0, 1: 0, 2: 0, 3: 0 };
    this.drawCounts[d] = 1;
    this.exchangeSubmissions.clear();
    const directions = count === 4 ? [1, -1, 2] : count === 3 ? [1, -1] : [1];
    this.exchangeDirection = directions[Math.floor(createSeededRandom(seed ^ 1480804423)() * directions.length)];
    this.emit("game:start", {
      type: "game:start",
      dealer: d,
      humanSeat,
      dealerSeat,
      seed,
      hands: { ...hands },
      dealSteps: steps,
      wallRemaining: remaining.length
    });
    if (this.openingExchange && !(this.openingExchange.mode === "free" && this.openingExchange.maxCount === 0)) {
      this.table.currentPhase = "exchange";
      this.table.openingExchange = { rules: { ...this.openingExchange }, submitted: [] };
      this.emitExchangeStatus();
      for (const id of this.activePlayerIds) {
        this.emitActionRequest(id, [{ type: "exchange", cards: defaultExchangeCards(this.players[id].hand, this.openingExchange) }]);
      }
    } else this.doDiscardPhase(d);
  }
  emitExchangeStatus() {
    const state = this.table.openingExchange;
    this.emit("exchange:status", { type: "exchange:status", rules: { ...state.rules }, submitted: [...state.submitted] });
  }
  submitExchange(playerId, action) {
    if (!this.players[playerId] || !this.openingExchange) return { accepted: false, reason: "wrong_player" };
    if (this.exchangeSubmissions.has(playerId)) return { accepted: false, reason: "already_responded" };
    if (!action || action.type !== "exchange") return { accepted: false, reason: "illegal_action" };
    const message = validateExchangeCards(this.players[playerId].hand, action.cards, this.openingExchange);
    if (message) return { accepted: false, reason: "illegal_action", message };
    if (this.openingExchange.source === "wall" && action.cards.length + [...this.exchangeSubmissions.values()].reduce((n, c) => n + c.length, 0) > this.table.wall.length) {
      return { accepted: false, reason: "illegal_action", message: "\u539F\u724C\u5899\u4E0D\u8DB3\u4EE5\u9012\u8865" };
    }
    this.exchangeSubmissions.set(playerId, cardSort(action.cards).map((c) => ({ ...c })));
    this.table.openingExchange.submitted = [...this.exchangeSubmissions.keys()];
    this.emitExchangeStatus();
    if (this.exchangeSubmissions.size === this.activePlayerIds.length) this.resolveExchange();
    return { accepted: true };
  }
  resolveExchange() {
    const order = this.activePlayerIds.map((i) => (this.table.dealer + i) % this.activePlayerIds.length);
    const outgoing = Object.fromEntries(order.map((id) => [id, this.exchangeSubmissions.get(id)]));
    const incoming = { 0: [], 1: [], 2: [], 3: [] };
    const kept = this.players.map((p) => {
      const hand = [...p.hand];
      for (const card of outgoing[p.id]) hand.splice(hand.findIndex((c) => cardEq(c, card)), 1);
      return hand;
    });
    const wall = [...this.table.wall];
    const source = this.openingExchange.source;
    if (source === "players") {
      for (const id of order) incoming[(id + this.exchangeDirection + this.activePlayerIds.length) % this.activePlayerIds.length] = outgoing[id].map((c) => ({ ...c }));
    } else {
      for (let round2 = 0; round2 < 14; round2++) for (const id of order) {
        if (round2 < outgoing[id].length) incoming[id].push(wall.pop());
      }
      wall.unshift(...order.flatMap((id) => outgoing[id]).reverse());
    }
    for (const id of order) this.players[id].hand = cardSort([...kept[id], ...incoming[id]]);
    this.table.wall = wall;
    const hands = Object.fromEntries(this.players.map((p) => [p.id, p.hand.map((c) => ({ ...c }))]));
    this.emit("exchange:resolved", {
      type: "exchange:resolved",
      source,
      direction: source === "players" ? this.exchangeDirection : null,
      hands,
      outgoing: structuredClone(outgoing),
      incoming: structuredClone(incoming),
      wallRemaining: wall.length
    });
    this.table.openingExchange = void 0;
    this.table.lastDrawn = this.players[this.table.dealer].hand.at(-1);
    this.doDiscardPhase(this.table.dealer);
  }
  /**
   * 玩家执行动作
   */
  play(playerId, action) {
    if (this.gameOver) return { accepted: false, reason: "game_over" };
    const phase = this.table.currentPhase;
    const current = this.table.currentPlayer;
    if (phase === "exchange") return this.submitExchange(playerId, action);
    if (phase === "discard" && playerId !== current) {
      return { accepted: false, reason: "wrong_player" };
    }
    if (phase === "response") {
      if (playerId === current) return { accepted: false, reason: "wrong_player" };
      if (!this.pendingResponsePlayers.has(playerId)) {
        return { accepted: false, reason: "not_pending_response" };
      }
      if (this.responseActions.has(playerId)) {
        return { accepted: false, reason: "already_responded" };
      }
      const requestedOptions = this.responseOptions.get(playerId) ?? [];
      if (!requestedOptions.some((option) => this.actionsEqual(option, action))) {
        return { accepted: false, reason: "illegal_action" };
      }
      this.responseActions.set(playerId, action);
      this.resolveResponseIfReady();
      return { accepted: true };
    }
    if (phase === "discard") {
      if (!this.isLegalAction(playerId, action)) {
        return { accepted: false, reason: "illegal_action" };
      }
      this.handleDiscardPhase(playerId, action);
      return { accepted: true };
    }
    return { accepted: false, reason: "invalid_phase" };
  }
  isLegalAction(playerId, requested) {
    const available = getAvailableActions(
      this.players[playerId],
      this.table,
      this.getContext(),
      this.scoringRules
    );
    return available.some((action) => this.actionsEqual(action, requested));
  }
  actionsEqual(available, requested) {
    if (available.type !== requested.type) return false;
    if (available.type === "discard" && requested.type === "discard") {
      return cardEq(available.card, requested.card);
    }
    if (available.type === "peng" && requested.type === "peng") {
      return cardEq(available.discard, requested.discard);
    }
    if (available.type === "ming_gang" && requested.type === "ming_gang") {
      return cardEq(available.discard, requested.discard);
    }
    if (available.type === "bu_gang" && requested.type === "bu_gang") {
      return cardEq(available.card, requested.card);
    }
    if (available.type === "an_gang" && requested.type === "an_gang") {
      return available.cards.length === requested.cards.length && available.cards.every((card, index) => cardEq(card, requested.cards[index]));
    }
    if (available.type === "bao_ting" && requested.type === "bao_ting") {
      return cardEq(available.card, requested.card);
    }
    return true;
  }
  handleDiscardPhase(playerId, action) {
    const player = this.players[playerId];
    switch (action.type) {
      case "discard": {
        const card = action.card;
        const idx = player.hand.findIndex((c) => cardEq(c, card));
        if (idx === -1) return;
        player.hand.splice(idx, 1);
        player.discardHistory.push(card);
        this.table.discardZone.push(card);
        this.table.discardRecords.push({ playerId, card: { ...card } });
        this.table.lastDiscard = card;
        this.table.lastDiscardIsGangShangPao = this.gangReplacementPlayer === playerId;
        this.table.lastDrawn = void 0;
        this.gangReplacementPlayer = void 0;
        this.emit("discard", {
          type: "discard",
          player: playerId,
          card
        });
        this.table.currentPhase = "response";
        this.clearResponseState();
        this.askResponses(playerId);
        break;
      }
      case "an_gang": {
        const cards = action.cards;
        if (cards.length !== 4 || !cards[0] || !cards.every((card) => cardEq(card, cards[0]))) return;
        let removed = 0;
        const toRemove = [];
        for (let i = player.hand.length - 1; i >= 0 && removed < 4; i--) {
          if (cardEq(player.hand[i], cards[0])) {
            toRemove.push(i);
            removed++;
          }
        }
        if (toRemove.length !== 4) return;
        for (const i of toRemove) player.hand.splice(i, 1);
        player.gangArea.push({
          cards: Array.from({ length: 4 }, () => ({ ...cards[0] })),
          type: "an"
        });
        this.table.tongXingZheng.add(playerId);
        this.gangReplacementPlayer = playerId;
        this.emit("gang", {
          type: "gang",
          player: playerId,
          gangType: "an",
          card: cards[0]
        });
        const result = replaceDraw(this.table.wall);
        if (result) {
          this.table.wall = result.remaining;
          this.table.lastDrawn = result.card;
          this.drawCounts[playerId] += 1;
          player.hand.push(result.card);
          player.hand = cardSort(player.hand);
          this.emit("draw", {
            type: "draw",
            player: playerId,
            card: result.card
          });
        }
        this.doDiscardPhase(playerId);
        break;
      }
      case "bu_gang": {
        const card = action.card;
        const idx = player.hand.findIndex((c) => cardEq(c, card));
        if (idx === -1) return;
        player.hand.splice(idx, 1);
        const canBeQiangGang = this.checkQiangGang(playerId, card);
        if (canBeQiangGang) {
          return;
        }
        let removedPengCards = 0;
        player.pengArea = player.pengArea.filter((pengCard) => {
          if (removedPengCards < 3 && cardEq(pengCard, card)) {
            removedPengCards++;
            return false;
          }
          return true;
        });
        player.gangArea.push({ cards: [card, card, card, card], type: "bu" });
        this.table.tongXingZheng.add(playerId);
        this.gangReplacementPlayer = playerId;
        this.emit("gang", {
          type: "gang",
          player: playerId,
          gangType: "bu",
          card
        });
        const result = replaceDraw(this.table.wall);
        if (result) {
          this.table.wall = result.remaining;
          this.table.lastDrawn = result.card;
          this.drawCounts[playerId] += 1;
          player.hand.push(result.card);
          player.hand = cardSort(player.hand);
          this.emit("draw", {
            type: "draw",
            player: playerId,
            card: result.card
          });
        }
        this.doDiscardPhase(playerId);
        break;
      }
      case "hu": {
        this.doHu(playerId, void 0, true);
        break;
      }
      case "bao_ting": {
        player.isBaoTing = true;
        player.hasBaoTing = true;
        this.emit("bao_ting", { type: "bao_ting", player: playerId, card: action.card });
        this.handleDiscardPhase(playerId, { type: "discard", card: action.card });
        break;
      }
    }
  }
  doDraw(playerId) {
    const result = draw(this.table.wall);
    if (!result) {
      this.doLiuju();
      return;
    }
    this.table.wall = result.remaining;
    this.table.currentPlayer = playerId;
    this.table.lastDrawn = result.card;
    this.table.lastDiscardIsGangShangPao = false;
    this.gangReplacementPlayer = void 0;
    this.table.currentPhase = "draw";
    const player = this.players[playerId];
    this.drawCounts[playerId] += 1;
    player.hand.push(result.card);
    player.hand = cardSort(player.hand);
    this.emit("draw", {
      type: "draw",
      player: playerId,
      card: result.card
    });
    this.doDiscardPhase(playerId);
  }
  doDiscardPhase(playerId) {
    this.table.currentPhase = "discard";
    this.table.currentPlayer = playerId;
    this.table.turnCount += 1;
    this.askAction(playerId);
  }
  askAction(playerId) {
    const player = this.players[playerId];
    const ctx = this.getContext();
    const available = getAvailableActions(player, this.table, ctx, this.scoringRules);
    this.emitActionRequest(playerId, available);
  }
  askResponses(discardingPlayer) {
    const discard = this.table.lastDiscard;
    if (!discard) return;
    const ctx = this.getContext();
    const huChoices = /* @__PURE__ */ new Map();
    for (const id of this.activePlayerIds) {
      if (id === discardingPlayer) continue;
      const available = getAvailableActions(this.players[id], this.table, ctx, this.scoringRules);
      if (!available.some((action) => action.type === "hu")) continue;
      huChoices.set(id, available.filter((action) => action.type === "hu" || action.type === "ming_gang" || action.type === "peng" || action.type === "pass"));
    }
    if (huChoices.size > 0) {
      this.requestResponseChoices("hu", huChoices);
      return;
    }
    this.askClaimResponses(discardingPlayer);
  }
  askClaimResponses(discardingPlayer, resolvedHuChoices = /* @__PURE__ */ new Map()) {
    const ctx = this.getContext();
    const claimChoices = /* @__PURE__ */ new Map();
    for (const id of this.activePlayerIds) {
      if (id === discardingPlayer || resolvedHuChoices.has(id)) continue;
      const available = getAvailableActions(this.players[id], this.table, ctx, this.scoringRules);
      const choices = available.filter((action) => action.type === "ming_gang" || action.type === "peng" || action.type === "pass");
      if (!choices.some((action) => action.type === "ming_gang" || action.type === "peng")) continue;
      claimChoices.set(id, choices);
    }
    this.requestResponseChoices("claim", claimChoices, resolvedHuChoices);
  }
  requestResponseChoices(stage, choicesByPlayer, initialResponses = /* @__PURE__ */ new Map()) {
    this.responseActions = new Map(initialResponses);
    this.responseOptions = new Map(choicesByPlayer);
    this.pendingResponsePlayers = /* @__PURE__ */ new Set([
      ...initialResponses.keys(),
      ...choicesByPlayer.keys()
    ]);
    this.responseStage = stage;
    if (choicesByPlayer.size === 0) {
      this.resolveResponse();
      return;
    }
    for (const [playerId, available] of choicesByPlayer) {
      this.emitActionRequest(playerId, available);
    }
  }
  emitActionRequest(playerId, available) {
    const snapshot = createDecisionSnapshot(
      this.getContext(),
      playerId,
      available,
      ++this.decisionCounter,
      this.scoringRules.enabledPatterns
    );
    this.emit("decision:snapshot", {
      type: "decision:snapshot",
      snapshot
    });
    const ai = this.aiControllers.get(playerId);
    if (ai) {
      const action = ai.onActionRequest(snapshot);
      this.play(playerId, action);
    } else {
      this.emit("action:request", {
        type: "action:request",
        player: playerId,
        available: snapshot.availableActions,
        snapshot
      });
    }
  }
  resolveResponse() {
    const discard = this.table.lastDiscard;
    if (!discard) return;
    const current = this.table.currentPlayer;
    const actions = this.responseActions;
    const huPlayers = [];
    const gangPlayers = [];
    const pengPlayers = [];
    for (const [id, action] of actions) {
      if (action.type === "hu") huPlayers.push(id);
      else if (action.type === "ming_gang") gangPlayers.push(id);
      else if (action.type === "peng") pengPlayers.push(id);
    }
    if (this.responseStage === "hu") {
      if (huPlayers.length > 0) {
        const orderedHuPlayers = this.orderResponders(current, huPlayers);
        this.clearResponseState();
        this.doMultiHu(orderedHuPlayers, current);
        return;
      }
      this.askClaimResponses(current, new Map(actions));
      return;
    }
    this.clearResponseState();
    if (gangPlayers.length > 0) {
      const gangId = this.nearestResponder(current, gangPlayers);
      const player = this.players[gangId];
      const card = discard;
      let removed = 0;
      const toRemove = [];
      for (let i = player.hand.length - 1; i >= 0 && removed < 3; i--) {
        if (cardEq(player.hand[i], card)) {
          toRemove.push(i);
          removed++;
        }
      }
      for (const i of toRemove) player.hand.splice(i, 1);
      player.gangArea.push({
        cards: [card, card, card, card],
        type: "ming",
        fromPlayer: current
      });
      const claimedDiscard = this.claimLastDiscard(current, gangId, "ming_gang");
      this.table.tongXingZheng.add(gangId);
      this.gangReplacementPlayer = gangId;
      this.table.lastDiscard = void 0;
      this.emit("gang", {
        type: "gang",
        player: gangId,
        gangType: "ming",
        card,
        fromPlayer: current
      });
      this.emitResponsibilityJiIfNeeded(claimedDiscard);
      const result = replaceDraw(this.table.wall);
      if (result) {
        this.table.wall = result.remaining;
        this.table.lastDrawn = result.card;
        this.drawCounts[gangId] += 1;
        player.hand.push(result.card);
        player.hand = cardSort(player.hand);
        this.emit("draw", {
          type: "draw",
          player: gangId,
          card: result.card
        });
      }
      this.doDiscardPhase(gangId);
      return;
    }
    if (pengPlayers.length > 0) {
      const pengId = this.nearestResponder(current, pengPlayers);
      const player = this.players[pengId];
      const card = discard;
      let removed = 0;
      const toRemove = [];
      for (let i = player.hand.length - 1; i >= 0 && removed < 2; i--) {
        if (cardEq(player.hand[i], card)) {
          toRemove.push(i);
          removed++;
        }
      }
      for (const i of toRemove) player.hand.splice(i, 1);
      player.pengArea.push(card, card, card);
      const claimedDiscard = this.claimLastDiscard(current, pengId, "peng");
      this.table.lastDiscard = void 0;
      this.emit("peng", {
        type: "peng",
        player: pengId,
        card,
        fromPlayer: current
      });
      this.emitResponsibilityJiIfNeeded(claimedDiscard);
      this.doDiscardPhase(pengId);
      return;
    }
    const unclaimedDiscard = this.findLastDiscardRecord(current);
    if (unclaimedDiscard && this.isFirstChangJiDiscard(unclaimedDiscard)) {
      this.emit("chong_feng_ji", {
        type: "chong_feng_ji",
        player: current,
        card: unclaimedDiscard.card
      });
    }
    const next = nextPlayer(current, this.activePlayerIds);
    this.doDraw(next);
  }
  resolveResponseIfReady() {
    if (this.table.currentPhase !== "response") return;
    const allResponded = [...this.pendingResponsePlayers].every((playerId) => this.responseActions.has(playerId));
    if (allResponded) {
      this.resolveResponse();
    }
  }
  nearestResponder(discardingPlayer, players) {
    return this.orderResponders(discardingPlayer, players)[0];
  }
  orderResponders(discardingPlayer, players) {
    return [...players].sort((left, right) => (left - discardingPlayer + this.players.length) % this.players.length - (right - discardingPlayer + this.players.length) % this.players.length);
  }
  clearResponseState() {
    this.responseActions.clear();
    this.responseOptions.clear();
    this.pendingResponsePlayers.clear();
    this.responseStage = null;
  }
  checkQiangGang(playerId, buGangCard) {
    for (const id of this.activePlayerIds) {
      if (id === playerId) continue;
      const other = this.players[id];
      if (canPlayerDianPaoHu(other, buGangCard, this.getContext(), {
        isQiangGang: true,
        isGangShangPao: false,
        isShaBaoHu: false
      })) {
        this.events.isQiangGang = true;
        this.table.lastDiscard = buGangCard;
        this.table.lastDiscardIsGangShangPao = false;
        this.doHu(id, playerId, false);
        return true;
      }
    }
    return false;
  }
  doHu(huPlayerId, dianPaoPlayer, isSelfDraw) {
    const card = isSelfDraw ? this.table.lastDrawn : this.table.lastDiscard;
    this.emit("hu", {
      type: "hu",
      player: huPlayerId,
      dianPaoPlayer,
      card,
      isSelfDraw
    });
    this.doSettlement([huPlayerId], dianPaoPlayer, isSelfDraw);
  }
  doMultiHu(huPlayerIds, dianPaoPlayer) {
    const card = this.table.lastDiscard;
    for (const huPlayerId of huPlayerIds) {
      this.emit("hu", {
        type: "hu",
        player: huPlayerId,
        dianPaoPlayer,
        card,
        isSelfDraw: false
      });
    }
    this.doSettlement(huPlayerIds, dianPaoPlayer, false);
  }
  doSettlement(huPlayerIds, dianPaoPlayer, isSelfDraw) {
    let claimedWinningDiscard = false;
    if (!isSelfDraw && dianPaoPlayer !== void 0) {
      const claimed = this.findLastDiscardRecord(dianPaoPlayer);
      if (claimed) {
        claimedWinningDiscard = true;
        const claimants = Array.isArray(huPlayerIds) ? huPlayerIds : [huPlayerIds];
        claimed.claimedBy = claimants[0];
        claimed.huClaimedBy = [...claimants];
        claimed.claimType = "hu";
        for (const claimant of claimants) this.emitResponsibilityJiIfNeeded(claimed, claimant);
      }
    }
    const ctx = this.getContext();
    const huCard = isSelfDraw ? this.table.lastDrawn : this.table.lastDiscard;
    const settledHuPlayerIds = Array.isArray(huPlayerIds) ? huPlayerIds : [huPlayerIds];
    const primaryHuPlayerId = settledHuPlayerIds[0];
    const winners = settledHuPlayerIds.map((huPlayerId) => {
      const ordinaryPatterns = getPatterns(ctx, huPlayerId, huCard, {
        handIncludesHuCard: isSelfDraw,
        scoringRules: this.scoringRules,
        ...!isSelfDraw && dianPaoPlayer !== void 0 ? { dianPaoPlayer } : {}
      });
      const openingPattern = isSelfDraw ? this.drawCounts[huPlayerId] === 1 ? "tian_hu" : void 0 : claimedWinningDiscard && this.drawCounts[huPlayerId] === 0 ? "di_hu" : void 0;
      const patterns = openingPattern ? [...ordinaryPatterns.filter((pattern) => pattern !== "normal"), openingPattern] : ordinaryPatterns;
      return { playerId: huPlayerId, patterns, specialHu: getSpecialHu(huPlayerId, ctx, {
        isQiangGang: this.events.isQiangGang,
        isGangShangHua: this.gangReplacementPlayer === huPlayerId && isSelfDraw,
        isGangShangPao: this.table.lastDiscardIsGangShangPao === true && !isSelfDraw
      }) };
    });
    const burnedDianPaoPlayer = !isSelfDraw && dianPaoPlayer !== void 0 && winners.some((winner) => winner.specialHu.includes("qiang_gang") || winner.specialHu.includes("gang_shang_pao")) ? dianPaoPlayer : void 0;
    const tingStatus = getSettlementTingStatus(
      this.players,
      settledHuPlayerIds,
      this.scoringRules
    );
    const flipResult = flipForJi(this.table.wall);
    const fanPaiJiCards = flipResult ? getFanPaiJiCards(flipResult.card, this.chickenRules) : [];
    const fanPaiJi = fanPaiJiCards[0];
    this.table.wall = flipResult?.remaining ?? this.table.wall;
    const jiScores = { 0: 0, 1: 0, 2: 0, 3: 0 };
    for (const id of this.activePlayerIds) {
      const result2 = calcJiScoreFull(
        id,
        ctx,
        fanPaiJiCards,
        primaryHuPlayerId,
        winners[0].specialHu,
        tingStatus[id],
        burnedDianPaoPlayer,
        this.scoringRules,
        this.chickenRules
      );
      jiScores[id] = result2.score;
    }
    const gangScores = { 0: 0, 1: 0, 2: 0, 3: 0 };
    for (const id of this.activePlayerIds) {
      const p = this.players[id];
      if (id === burnedDianPaoPlayer) {
        gangScores[id] = 0;
        continue;
      }
      gangScores[id] = calcGangScore(p, this.scoringRules);
    }
    const metadata = {
      winningCard: huCard,
      flippedCard: flipResult?.card,
      fanPaiJi,
      fanPaiJiCards,
      changJiCards: this.chickenRules.enabled.changJi ? this.chickenRules.changJiCards : [],
      jinJiEnabled: this.chickenRules.enabled.jinJi,
      chongFengJiEnabled: this.chickenRules.enabled.chongFengJi,
      isSelfDraw,
      discardRecords: this.table.discardRecords
    };
    const result = settledHuPlayerIds.length > 1 ? multiHuSettlement(
      this.players,
      winners,
      dianPaoPlayer,
      jiScores,
      gangScores,
      tingStatus,
      metadata,
      this.scoringRules,
      this.chickenRules
    ) : fullSettlement(
      this.players,
      primaryHuPlayerId,
      isSelfDraw ? "zimo" : "dianpao",
      dianPaoPlayer,
      winners[0].patterns,
      winners[0].specialHu,
      jiScores,
      gangScores,
      tingStatus,
      metadata,
      this.scoringRules,
      this.chickenRules
    );
    result.dealer = this.table.dealer;
    this.table.currentPhase = "settlement";
    this.emit("settlement", {
      type: "settlement",
      result
    });
    this.emit("game:over", {
      type: "game:over",
      result
    });
    this.gameOver = true;
  }
  doLiuju() {
    const tingStatus = getSettlementTingStatus(this.players, null, this.scoringRules);
    const result = liujuSettlement(
      this.players,
      tingStatus,
      this.table.discardRecords,
      this.scoringRules,
      this.chickenRules
    );
    result.dealer = this.table.dealer;
    this.table.currentPhase = "settlement";
    this.emit("settlement", {
      type: "settlement",
      result
    });
    this.emit("game:over", {
      type: "game:over",
      result
    });
    this.gameOver = true;
  }
  /** 手动触发流局（用于测试） */
  forceLiuju() {
    this.doLiuju();
  }
  claimLastDiscard(fromPlayer, claimedBy, claimType) {
    for (let index = this.table.discardRecords.length - 1; index >= 0; index -= 1) {
      const record = this.table.discardRecords[index];
      if (record.playerId === fromPlayer && !record.claimType) {
        record.claimedBy = claimedBy;
        record.claimType = claimType;
        return record;
      }
    }
    return void 0;
  }
  findLastDiscardRecord(fromPlayer) {
    for (let index = this.table.discardRecords.length - 1; index >= 0; index -= 1) {
      const record = this.table.discardRecords[index];
      if (record.playerId === fromPlayer && !record.claimType) return record;
    }
    return void 0;
  }
  isFirstChangJiDiscard(record) {
    if (!this.chickenRules.enabled.changJi || !this.chickenRules.enabled.chongFengJi) return false;
    if (!isChangJi(record.card, this.chickenRules.changJiCards)) return false;
    return this.table.discardRecords.find((candidate) => cardEq(candidate.card, record.card)) === record;
  }
  emitResponsibilityJiIfNeeded(record, claimedBy = record?.claimedBy) {
    if (claimedBy === void 0 || !record?.claimType || !this.isFirstChangJiDiscard(record)) return;
    this.emit("responsibility_ji", {
      type: "responsibility_ji",
      player: claimedBy,
      fromPlayer: record.playerId,
      card: record.card,
      claimType: record.claimType
    });
  }
};

// Engine/config/jianGangFive.ts
var JIAN_GANG_FIVE = {
  id: "jian-gang-five",
  name: "\u89C1\u6760\u4E94",
  scoringRules: createScoringRules({
    patternScores: {
      normal: 5,
      da_dui_zi: 10,
      qing_yi_se: 20,
      qi_dui: 20,
      long_qi_dui: 40,
      tian_di_hu: 40,
      bao_ting_hu: 20
    },
    ji: {
      changJiScore: 2,
      fanPaiJiScore: 1,
      chongFengJiMultiplier: 2
    },
    gangScores: { ming: 5, an: 10, bu: 5 },
    enabledPatterns: { diLong: true }
  }),
  chickenRules: createChickenRules()
};

// Engine/agent/types.ts
var MAHJONG_AGENT_PROTOCOL_VERSION = 3;
var GUIZHOU_CONSERVATIVE_V3_VERSION = "guizhou-conservative-v3";
var GUIZHOU_HIGH_VARIANCE_V2_VERSION = "guizhou-high-variance-v2";
var GUIZHOU_BALANCED_VERSION = "guizhou-balanced-v1";

// Engine/agent/protocol.ts
function stableValue(value) {
  if (Array.isArray(value)) return value.map(stableValue);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).sort(([left], [right]) => left.localeCompare(right)).map(([key, nested]) => [key, stableValue(nested)])
    );
  }
  return value;
}
function actionFingerprint(action) {
  return JSON.stringify(stableValue(action));
}
function createAgentCandidates(snapshot) {
  const featureContext = createCandidateFeatureContext(snapshot);
  return (snapshot.phase === "exchange" ? exchangeCandidates(snapshot) : snapshot.availableActions).map((action, index) => ({
    actionId: `a${index}`,
    action,
    fingerprint: actionFingerprint(action),
    features: extractCandidateFeatures(snapshot, action, featureContext)
  }));
}
function createAgentDecisionRequest(input) {
  return {
    protocolVersion: MAHJONG_AGENT_PROTOCOL_VERSION,
    requestId: input.requestId,
    sessionId: input.sessionId,
    decisionId: input.snapshot.decisionId,
    playerId: input.snapshot.playerId,
    strategy: input.strategy,
    snapshot: input.snapshot,
    candidates: createAgentCandidates(input.snapshot),
    attempt: input.attempt ?? 1,
    previousRejection: input.previousRejection ?? null
  };
}
function resolveAgentStrategyConfig(strategy) {
  const resolved = {
    ...strategy,
    decisionMode: strategy.decisionMode ?? "agent",
    algorithmRuleSet: strategy.algorithmRuleSet ?? "guizhou"
  };
  if (resolved.decisionMode === "algorithm" && resolved.algorithmRuleSet === "guizhou" && resolved.profile === "conservative" && !resolved.strategyVersion) {
    resolved.strategyVersion = GUIZHOU_CONSERVATIVE_V3_VERSION;
  }
  if (resolved.decisionMode === "algorithm" && resolved.algorithmRuleSet === "guizhou" && resolved.profile === "high_variance" && !resolved.strategyVersion) {
    resolved.strategyVersion = GUIZHOU_HIGH_VARIANCE_V2_VERSION;
  }
  if (resolved.decisionMode === "algorithm" && resolved.profile === "balanced" && !resolved.strategyVersion) {
    resolved.strategyVersion = GUIZHOU_BALANCED_VERSION;
  }
  return resolved;
}

// Engine/agent/fallback.ts
var WEIGHTS = {
  conservative: { progress: 0.45, waitWidth: 0.3, value: 0.1, chicken: 0, safety: 0.1, flexibility: 0.15, variance: -0.1 },
  balanced: { progress: 0.4, waitWidth: 0.25, value: 0.18, chicken: 0.04, safety: 0.12, flexibility: 0.12, variance: 0 },
  aggressive: { progress: 0.3, waitWidth: 0.2, value: 0.25, chicken: 0.1, safety: 0.1, flexibility: 0.1, variance: 0.05 },
  high_variance: { progress: 0.15, waitWidth: 0.05, value: 0.4, chicken: 0.3, safety: 0, flexibility: 0.05, variance: 0.3 }
};
var BAO_TING_BONUS = {
  conservative: 0.25,
  balanced: 0.2,
  aggressive: 0.12,
  high_variance: -0.08
};
function score(candidate, profile) {
  const features = candidate.features;
  const weights = WEIGHTS[profile];
  const shanten = features.shantenAfter ?? 6;
  const progress = Math.max(0, Math.min(1, 1 - shanten / 6));
  const waitWidth = Math.min(1, (features.waitRemainingAfter ?? 0) / 12);
  const flexibility = Math.min(1, (features.ukeireRemaining ?? 0) / 24);
  const safety = 1 - features.tileRisk;
  return weights.progress * progress + weights.waitWidth * waitWidth + weights.value * features.handValuePotential + weights.chicken * features.earlyChargeChickenValue + weights.safety * safety + weights.flexibility * flexibility + weights.variance * features.variance + (candidate.action.type === "bao_ting" ? BAO_TING_BONUS[profile] : 0);
}
function chooseFallbackCandidate(snapshot, profile, candidates = createAgentCandidates(snapshot)) {
  if (snapshot.phase === "exchange") {
    const chosen = chooseExchange(snapshot, profile, candidates.flatMap((c) => c.action.type === "exchange" ? [c.action] : [])).action;
    return candidates.find((c) => c.action.type === "exchange" && exchangeKey(c.action.cards) === exchangeKey(chosen.cards));
  }
  candidates = preferMissingSuitActions(snapshot, candidates, (candidate) => candidate.action);
  if (candidates.length === 0) {
    throw new Error("\u51B3\u7B56\u5FEB\u7167\u6CA1\u6709\u5408\u6CD5\u5019\u9009\u52A8\u4F5C");
  }
  const hu = candidates.find((candidate) => candidate.action.type === "hu");
  if (hu) return hu;
  if (candidates.length === 1) return candidates[0];
  if (snapshot.phase === "response") {
    const pass = candidates.find((candidate) => candidate.action.type === "pass");
    if (profile === "conservative") return pass ?? candidates[0];
    const gang = candidates.find((candidate) => candidate.action.type === "ming_gang");
    if (gang) return gang;
    const peng = candidates.find((candidate) => candidate.action.type === "peng");
    if (peng) return peng;
    return pass ?? candidates[0];
  }
  const plays = candidates.filter((candidate) => candidate.action.type === "discard" || candidate.action.type === "bao_ting");
  if (plays.length === 0) return candidates[0];
  let eligible = plays;
  if (profile === "conservative") {
    const avoidsPrematureChicken = plays.filter((candidate) => !candidate.features.wouldChargeChicken || candidate.features.isTingAfter === true);
    if (avoidsPrematureChicken.length > 0) eligible = avoidsPrematureChicken;
  }
  return [...eligible].sort((left, right) => {
    const scoreDifference = score(right, profile) - score(left, profile);
    if (Math.abs(scoreDifference) > Number.EPSILON) return scoreDifference;
    return left.fingerprint.localeCompare(right.fingerprint);
  })[0];
}

// Agent/algorithm/metrics.ts
function projectCandidate(snapshot, candidate) {
  const action = candidate.action;
  if (action.type === "discard" || action.type === "bao_ting") {
    const features = candidate.features;
    if (features.shantenAfter !== null) {
      const hand2 = removeCopies(snapshot.self.hand, action.card, 1) ?? snapshot.self.hand;
      return {
        shanten: features.shantenAfter,
        isTing: features.isTingAfter === true,
        waitKinds: features.waitKindsAfter ?? 0,
        waitRemaining: features.waitRemainingAfter ?? 0,
        ukeireKinds: features.ukeireKinds ?? 0,
        ukeireRemaining: features.ukeireRemaining ?? 0,
        pattern: patternPotential({ hand: hand2, pengArea: snapshot.self.pengArea, gangArea: snapshot.self.gangArea }),
        tileRisk: features.tileRisk,
        commitmentCost: features.commitmentCost,
        variance: features.variance
      };
    }
    const hand = removeCopies(snapshot.self.hand, action.card, 1) ?? snapshot.self.hand;
    return projectionFor(snapshot, {
      hand,
      pengArea: snapshot.self.pengArea,
      gangArea: snapshot.self.gangArea
    }, candidate.features.tileRisk, candidate.features.commitmentCost, candidate.features.variance);
  }
  if (action.type === "peng") {
    const hand = removeCopies(snapshot.self.hand, action.discard, 2);
    if (!hand) return currentProjection(snapshot, candidate);
    const projected = {
      hand,
      pengArea: [...snapshot.self.pengArea, action.discard, action.discard, action.discard],
      gangArea: snapshot.self.gangArea
    };
    return bestForcedDiscardProjection(snapshot, projected, candidate);
  }
  if (action.type === "ming_gang") {
    const hand = removeCopies(snapshot.self.hand, action.discard, 3);
    if (!hand) return currentProjection(snapshot, candidate);
    return projectionFor(snapshot, {
      hand,
      pengArea: snapshot.self.pengArea,
      gangArea: [...snapshot.self.gangArea, {
        type: "ming",
        cards: [action.discard, action.discard, action.discard, action.discard],
        fromPlayer: action.respondingTo.playerId
      }]
    }, candidate.features.tileRisk, candidate.features.commitmentCost, candidate.features.variance);
  }
  if (action.type === "an_gang") {
    const hand = removeCopies(snapshot.self.hand, action.cards[0], 4);
    if (!hand) return currentProjection(snapshot, candidate);
    return projectionFor(snapshot, {
      hand,
      pengArea: snapshot.self.pengArea,
      gangArea: [...snapshot.self.gangArea, { type: "an", cards: [...action.cards] }]
    }, candidate.features.tileRisk, candidate.features.commitmentCost, candidate.features.variance);
  }
  if (action.type === "bu_gang") {
    const hand = removeCopies(snapshot.self.hand, action.card, 1);
    if (!hand) return currentProjection(snapshot, candidate);
    const pengArea = removeCopies(snapshot.self.pengArea, action.card, 3) ?? snapshot.self.pengArea;
    return projectionFor(snapshot, {
      hand,
      pengArea,
      gangArea: [...snapshot.self.gangArea, {
        type: "bu",
        cards: [action.card, action.card, action.card, action.card]
      }]
    }, candidate.features.tileRisk, candidate.features.commitmentCost, candidate.features.variance);
  }
  return currentProjection(snapshot, candidate);
}
function currentProjection(snapshot, candidate) {
  return projectionFor(snapshot, {
    hand: snapshot.self.hand,
    pengArea: snapshot.self.pengArea,
    gangArea: snapshot.self.gangArea
  }, candidate.features.tileRisk, candidate.features.commitmentCost, candidate.features.variance);
}
function bestForcedDiscardProjection(snapshot, projected, candidate) {
  const options = projectedDiscardOptions(snapshot, projected).map((card) => {
    const hand = removeCopies(projected.hand, card, 1) ?? projected.hand;
    return projectionFor(
      snapshot,
      { ...projected, hand },
      candidate.features.tileRisk,
      0.55,
      candidate.features.variance
    );
  });
  if (options.length === 0) {
    return projectionFor(
      snapshot,
      projected,
      candidate.features.tileRisk,
      0.55,
      candidate.features.variance
    );
  }
  return options.sort(compareProjection)[0];
}
function compareProjection(left, right) {
  if (left.shanten !== right.shanten) return left.shanten - right.shanten;
  if (left.waitRemaining !== right.waitRemaining) return right.waitRemaining - left.waitRemaining;
  if (left.ukeireRemaining !== right.ukeireRemaining) return right.ukeireRemaining - left.ukeireRemaining;
  return right.pattern.guizhou - left.pattern.guizhou;
}
function projectionFor(snapshot, projected, tileRisk, commitmentCost, variance) {
  const meldCount = Math.floor(projected.pengArea.length / 3) + projected.gangArea.length;
  const visibleCounts = cardsToCountMap(allVisibleCards2(snapshot));
  const calculatedShanten = calculateShanten(projected.hand, meldCount);
  const diLongWait = getDiLongWaitCard({
    ...snapshot.self,
    hand: projected.hand,
    pengArea: projected.pengArea,
    gangArea: projected.gangArea,
    discardHistory: [],
    isTing: false
  }, { enabledPatterns: snapshot.enabledPatterns ?? { diLong: false } });
  let waits = calculatedShanten <= 0 ? getTingCards(projected.hand, meldCount) : [];
  if (diLongWait && !waits.some((card) => cardEq(card, diLongWait))) waits.push(diLongWait);
  const player = { ...snapshot.self, ...projected, discardHistory: [], isTing: false, gameRules: snapshot.gameRules };
  waits = waits.filter((c) => isAllowedCard(player, c) && !isFlowerPig(player, c));
  const isTing = waits.length > 0;
  const shanten = isTing ? 0 : Math.max(calculatedShanten, missingSuitDistance(player));
  const waitRemaining = waits.reduce(
    (total, card) => total + remainingCount2(card, visibleCounts),
    0
  );
  const ukeire = isTing ? { kinds: waits.length, remaining: waitRemaining } : calculateUkeireMetrics(projected.hand, meldCount, Math.max(0, calculatedShanten), visibleCounts);
  return {
    shanten,
    isTing,
    waitKinds: waits.length,
    waitRemaining,
    ukeireKinds: ukeire.kinds,
    ukeireRemaining: ukeire.remaining,
    pattern: patternPotential(projected),
    tileRisk,
    commitmentCost,
    variance
  };
}
function patternPotential(projected) {
  const allOwned = [
    ...projected.hand,
    ...projected.pengArea,
    ...projected.gangArea.flatMap((entry) => entry.cards)
  ];
  const counts = cardsToCountMap(projected.hand);
  const countValues = [...counts.values()];
  const pairs = countValues.filter((count) => count >= 2).length;
  const triplets = countValues.filter((count) => count >= 3).length + Math.floor(projected.pengArea.length / 3) + projected.gangArea.length;
  const exposedMelds = Math.floor(projected.pengArea.length / 3) + projected.gangArea.filter((entry) => entry.type !== "an").length;
  const suitCounts = /* @__PURE__ */ new Map();
  for (const card of allOwned) suitCounts.set(card.suit, (suitCounts.get(card.suit) ?? 0) + 1);
  const fullFlush = allOwned.length === 0 ? 0 : Math.max(...suitCounts.values()) / allOwned.length;
  const sevenPairs = exposedMelds > 0 ? 0 : Math.min(1, pairs / 7);
  const allPungs = Math.min(1, (triplets + Math.min(1, pairs) * 0.65) / 4.65);
  const concealed = exposedMelds === 0 ? 1 : Math.max(0, 1 - exposedMelds / 4);
  return {
    fullFlush,
    sevenPairs,
    allPungs,
    concealed,
    guizhou: clamp(
      fullFlush * 0.34 + sevenPairs * 0.28 + allPungs * 0.28 + concealed * 0.1
    )
  };
}
function allVisibleCards2(snapshot) {
  return [
    ...allCards().filter((c) => snapshot.gameRules && !snapshot.gameRules.allowedSuits.includes(c.suit)),
    ...snapshot.self.hand,
    ...snapshot.self.pengArea,
    ...snapshot.self.gangArea.flatMap((entry) => entry.cards),
    ...Object.values(snapshot.discardsByPlayer).flat(),
    ...snapshot.opponents.flatMap((player) => [
      ...player.pengArea,
      ...player.gangArea.flatMap((entry) => entry.cards)
    ])
  ];
}
function remainingCount2(card, visibleCounts) {
  return Math.max(0, 4 - (visibleCounts.get(cardKey(card)) ?? 0));
}
function projectedDiscardOptions(snapshot, projected) {
  const cards = [...new Map(projected.hand.map((card) => [cardKey(card), card])).values()];
  return preferMissingSuitActions(
    { ...snapshot, self: { ...snapshot.self, ...projected } },
    cards,
    (card) => ({ type: "discard", card })
  );
}
function removeCopies(cards, target, count) {
  const result = [...cards];
  for (let index = 0; index < count; index += 1) {
    const position = result.findIndex((card) => cardEq(card, target));
    if (position < 0) return null;
    result.splice(position, 1);
  }
  return result;
}
function clamp(value) {
  return Math.max(0, Math.min(1, value));
}

// Agent/algorithm/scoring.ts
function structuralScore(projection, profile, weights, value) {
  const profileWeights = weights[profile];
  const progress = Math.max(0, 6 - projection.shanten);
  const waiting = projection.isTing ? 1 : 0;
  return progress * 900 * profileWeights.speed + waiting * 1800 * profileWeights.speed + projection.waitKinds * 110 * profileWeights.waits + projection.waitRemaining * 45 * profileWeights.waits + projection.ukeireKinds * 35 * profileWeights.ukeire + projection.ukeireRemaining * 14 * profileWeights.ukeire + value * 800 * profileWeights.value + (1 - projection.tileRisk) * 260 * profileWeights.safety - projection.commitmentCost * 260 * profileWeights.calls + projection.variance * 220 * profileWeights.variance;
}
function finishDecision(scored, model) {
  if (scored.length === 0) throw new Error("\u903B\u8F91\u7B97\u6CD5\u6CA1\u6709\u53EF\u8BC4\u4F30\u7684\u5019\u9009\u52A8\u4F5C");
  const sorted = [...scored].sort((left, right) => {
    const difference = right.score - left.score;
    if (Math.abs(difference) > Number.EPSILON) return difference;
    return left.candidate.actionId.localeCompare(right.candidate.actionId);
  });
  const best = sorted[0];
  const second = sorted[1];
  const gap = second ? Math.max(0, best.score - second.score) : 500;
  const confidence = best.candidate.action.type === "hu" ? 0.99 : Math.min(0.95, 0.56 + gap / 1800);
  return {
    actionId: best.candidate.actionId,
    confidence,
    reasonCode: best.reasonCode,
    rationale: best.rationale,
    model
  };
}
function winDecision(snapshot, model) {
  const hu = snapshot.availableActions.findIndex((action) => action.type === "hu");
  return hu >= 0 ? {
    actionId: `a${hu}`,
    confidence: 0.99,
    reasonCode: "WIN_AVAILABLE",
    rationale: "\u5F53\u524D\u5B58\u5728\u5408\u6CD5\u80E1\u724C\u52A8\u4F5C\uFF0C\u76F4\u63A5\u80E1\u724C\u3002",
    model
  } : null;
}

// Agent/algorithm/guizhou-v3.ts
function conservativeTileDanger(snapshot, card) {
  const visible = cardsToCountMap([
    ...snapshot.self.hand,
    ...snapshot.self.pengArea,
    ...snapshot.self.gangArea.flatMap((g) => g.cards),
    ...Object.values(snapshot.discardsByPlayer).flat(),
    ...snapshot.opponents.flatMap((p) => [...p.pengArea, ...p.gangArea.flatMap((g) => g.cards)])
  ]);
  const unseen = (rank) => rank < 1 || rank > 9 ? 0 : Math.max(0, 4 - (visible.get(cardKey({ ...card, rank })) ?? 0));
  const pair = unseen(card.rank) / 4;
  const sequence = (unseen(card.rank - 2) * unseen(card.rank - 1) + unseen(card.rank - 1) * unseen(card.rank + 1) + unseen(card.rank + 1) * unseen(card.rank + 2)) / 48;
  return Math.max(0, ...snapshot.opponents.map((p) => {
    const melds = p.pengArea.length / 3 + p.gangArea.length;
    const pressure = Math.min(1, (p.isBaoTing ? 0.7 : 0) + melds * 0.13 + (1 - Math.min(1, snapshot.wallRemaining / 68)) * 0.35);
    const discarded = snapshot.discardsByPlayer[p.id].some((c) => cardEq(c, card));
    return pressure * (0.2 + pair * 0.4 + sequence * 0.4) * (discarded ? 0.8 : 1);
  }));
}
function speedScore(p, danger) {
  return -p.shanten * 5e3 + (p.isTing ? 6500 : 0) + (p.isTing ? Math.min(1600, p.waitRemaining * 110 + p.waitKinds * 35) : Math.min(1400, p.ukeireRemaining * 22 + p.ukeireKinds * 12)) - danger * 1800;
}
function decideConservativeV3(request) {
  const win = winDecision(request.snapshot, GUIZHOU_CONSERVATIVE_V3_VERSION);
  if (win) return win;
  const snapshot = request.snapshot;
  const riskCache = /* @__PURE__ */ new Map();
  const tileDanger = (card) => {
    const key = cardKey(card);
    if (!riskCache.has(key)) riskCache.set(key, conservativeTileDanger(snapshot, card));
    return riskCache.get(key);
  };
  const scored = request.candidates.map((candidate) => {
    const action = candidate.action;
    let projection;
    let danger = 0;
    if (action.type === "discard" || action.type === "bao_ting" || action.type === "bu_gang") {
      danger = tileDanger(action.card);
    }
    if (action.type === "peng") {
      let removed = 0;
      const hand = snapshot.self.hand.filter((c) => {
        if (removed < 2 && cardEq(c, action.discard)) {
          removed++;
          return false;
        }
        return true;
      });
      const melds = {
        pengArea: [...snapshot.self.pengArea, action.discard, action.discard, action.discard],
        gangArea: snapshot.self.gangArea
      };
      const options = projectedDiscardOptions(snapshot, { ...melds, hand }).map((card) => {
        const index = hand.findIndex((c) => cardEq(c, card));
        const p = projectionFor(snapshot, {
          hand: hand.filter((_, i) => i !== index),
          ...melds
        }, 0, 0, 0);
        const risk = tileDanger(card);
        return { p, risk, score: speedScore(p, risk) };
      }).sort((a, b) => b.score - a.score);
      if (options[0]) {
        projection = options[0].p;
        danger = options[0].risk;
      } else projection = projectCandidate(snapshot, candidate);
    } else projection = projectCandidate(snapshot, candidate);
    let score2 = speedScore(projection, danger);
    if (action.type === "peng") score2 += 200;
    if (action.type.includes("gang")) score2 += snapshot.self.hasTongXingZheng ? 100 : 500;
    if (action.type === "bao_ting") score2 += 400;
    if (candidate.features.wouldChargeChicken && !projection.isTing) score2 -= 180;
    if (snapshot.opponents.some((p) => p.isBaoTing) && projection.shanten >= 2) score2 -= danger * 9e3;
    return {
      candidate,
      projection,
      score: score2,
      reasonCode: "GUIZHOU_V3_SPEED_SAFETY",
      rationale: `V3\uFF1A${projection.shanten}\u5411\u542C\uFF0C\u542C\u5F20\u4F59\u91CF${projection.waitRemaining}\uFF0C\u8FDB\u5F20${projection.ukeireRemaining}\uFF1B\u516C\u5F00\u4FE1\u606F\u98CE\u9669${danger.toFixed(2)}\u3002`
    };
  });
  return finishDecision(scored, GUIZHOU_CONSERVATIVE_V3_VERSION);
}

// Agent/algorithm/guizhou-high-variance-v2.ts
var WEIGHTS2 = {
  conservative: { speed: 1, waits: 1, ukeire: 1, value: 1, safety: 1, calls: 1, variance: 0 },
  aggressive: { speed: 1, waits: 1, ukeire: 1, value: 1, safety: 1, calls: 1, variance: 0 },
  high_variance: {
    speed: 0.72,
    waits: 0.72,
    ukeire: 0.66,
    value: 0,
    safety: 0.08,
    calls: 0.32,
    variance: 0.8
  }
};
function decideHighVarianceV2(request) {
  const immediateWin = winDecision(request.snapshot, GUIZHOU_HIGH_VARIANCE_V2_VERSION);
  if (immediateWin) return immediateWin;
  if (request.candidates.length === 1) {
    return {
      actionId: request.candidates[0].actionId,
      confidence: 0.95,
      reasonCode: "ONLY_LEGAL_ACTION",
      rationale: "\u5F53\u524D\u53EA\u6709\u4E00\u4E2A\u5408\u6CD5\u5019\u9009\u52A8\u4F5C\u3002",
      model: GUIZHOU_HIGH_VARIANCE_V2_VERSION
    };
  }
  const scored = request.candidates.map((candidate) => {
    const projection = projectCandidate(request.snapshot, candidate);
    const action = candidate.action;
    const route = bigHandRoute(projection.pattern);
    const stageMultiplier = request.snapshot.wallRemaining > 44 ? 1.28 : request.snapshot.wallRemaining > 24 ? 1.12 : 1;
    let score2 = structuralScore(projection, "high_variance", WEIGHTS2, 0) + route.score * stageMultiplier;
    if (action.type === "bao_ting") score2 += 5200;
    const chargesChicken = (action.type === "discard" || action.type === "bao_ting") && candidate.features.wouldChargeChicken;
    if (chargesChicken) {
      score2 += 260 + candidate.features.earlyChargeChickenValue * 180;
    }
    if (action.type === "pass") score2 += 120;
    if (action.type === "peng") {
      score2 -= 120;
      if (route.name === "all_pungs" || route.name === "full_flush") score2 += 360;
    }
    if (action.type === "ming_gang" || action.type === "an_gang" || action.type === "bu_gang") {
      score2 += 420;
      if (route.name === "all_pungs" || route.name === "full_flush") score2 += 420;
      score2 -= candidate.features.opponentPressure * 180;
    }
    return {
      candidate,
      projection,
      score: score2,
      reasonCode: reasonCode(action.type, route.name, projection.isTing, chargesChicken),
      rationale: rationale(action.type, route.label, projection, chargesChicken)
    };
  });
  return finishDecision(scored, GUIZHOU_HIGH_VARIANCE_V2_VERSION);
}
function bigHandRoute(pattern) {
  const routes = [
    {
      name: "full_flush",
      label: "\u6E05\u4E00\u8272",
      // 三门平均分布不应被误判为清一色路线；超过 40% 后快速提高投入。
      score: Math.pow(Math.max(0, (pattern.fullFlush - 0.4) / 0.6), 1.55) * 10500
    },
    {
      name: "seven_pairs",
      label: "\u4E03\u5BF9",
      score: Math.pow(pattern.sevenPairs, 1.7) * pattern.concealed * 10500
    },
    {
      name: "all_pungs",
      label: "\u5927\u5BF9\u5B50",
      score: Math.pow(pattern.allPungs, 1.7) * 9e3
    }
  ];
  routes.sort((left, right) => right.score - left.score);
  const [best, second] = routes;
  return { ...best, score: best.score + second.score * 0.12 };
}
function reasonCode(actionType, route, isTing, chargesChicken) {
  if (actionType === "bao_ting") return "GUIZHOU_V2_BIG_HAND_BAO_TING";
  if (isTing) return "GUIZHOU_V2_BIG_HAND_TING";
  if (chargesChicken) return "GUIZHOU_V2_CHARGE_CHICKEN";
  if (actionType === "pass") return "GUIZHOU_V2_KEEP_BIG_HAND_ROUTE";
  if (actionType === "peng" || actionType.includes("gang")) return "GUIZHOU_V2_BIG_HAND_CALL";
  return `GUIZHOU_V2_${route.toUpperCase()}`;
}
function rationale(actionType, routeLabel, projection, chargesChicken) {
  const progress = projection.isTing ? `\u5DF2\u8FDB\u5165${projection.waitKinds}\u79CD\u3001\u7EA6${projection.waitRemaining}\u5F20\u542C\u724C` : `\u5F53\u524D${projection.shanten}\u5411\u542C\u3001\u7EA6${projection.ukeireRemaining}\u5F20\u8FDB\u5F20`;
  if (actionType === "bao_ting") return `\u62A5\u542C\u80E1\u5C5E\u4E8E\u5927\u724C\uFF0C\u4F18\u5148\u9501\u5B9A\uFF1B${progress}\u3002`;
  if (chargesChicken) return `\u5728\u4FDD\u7559${routeLabel}\u8DEF\u7EBF\u7684\u540C\u65F6\u5C1D\u8BD5\u51B2\u950B\u9E21\uFF1B${progress}\u3002`;
  if (actionType === "pass") return `\u8FC7\u724C\u907F\u514D\u7834\u574F${routeLabel}\u9AA8\u67B6\uFF1B${progress}\u3002`;
  if (actionType === "peng" || actionType.includes("gang")) {
    return `\u526F\u9732\u540E\u4ECD\u4EE5${routeLabel}\u4E3A\u4E3B\u8981\u5927\u724C\u8DEF\u7EBF\uFF1B${progress}\u3002`;
  }
  return `\u4F18\u5148\u4FDD\u7559${routeLabel}\u9AA8\u67B6\uFF1B${progress}\u3002`;
}

// Agent/algorithm/guizhou-balanced.ts
function routeStrength(pattern) {
  return Math.max(0, (pattern.fullFlush - 0.45) / 0.55, pattern.sevenPairs, pattern.allPungs);
}
function balancedAttack(snapshot) {
  const { self } = snapshot;
  const melds = self.pengArea.length / 3 + self.gangArea.length;
  const distance = calculateShanten(self.hand, melds);
  const readiness = Math.max(0, Math.min(1, (4 - distance) / 3));
  const strength = routeStrength(patternPotential(self));
  const suits = snapshot.gameRules?.allowedSuits.length ?? 3;
  const initialWall = suits * 36 - (1 + snapshot.opponents.length) * 13 - 1;
  const timeLeft = Math.min(1, snapshot.wallRemaining / initialWall);
  const pressure = snapshot.opponents.some((player) => player.isBaoTing) ? 0.45 : 1;
  return timeLeft * pressure * (0.4 * readiness + 0.6 * strength * strength);
}
function decideBalanced(request) {
  const { snapshot } = request;
  const win = winDecision(snapshot, GUIZHOU_BALANCED_VERSION);
  if (win) return win;
  const attack = balancedAttack(snapshot);
  const scored = request.candidates.map((candidate) => {
    const projection = projectCandidate(snapshot, candidate);
    const action = candidate.action;
    const risk = action.type === "discard" || action.type === "bao_ting" || action.type === "bu_gang" ? conservativeTileDanger(snapshot, action.card) : projection.tileRisk;
    const route = routeStrength(projection.pattern);
    const progress = -projection.shanten * (3500 - 1500 * attack) + (projection.isTing ? 4e3 + projection.waitRemaining * 95 + projection.waitKinds * 35 : Math.min(1300, projection.ukeireRemaining * 20 + projection.ukeireKinds * 12));
    let score2 = progress + attack * route * route * 6500 - risk * (3400 - 1800 * attack);
    if (action.type === "bao_ting") score2 += 800;
    if (action.type.includes("gang")) score2 += 300 + 300 * attack;
    if (candidate.features.wouldChargeChicken) score2 += 450 * attack - 180;
    return {
      candidate,
      projection,
      score: score2,
      reasonCode: "GUIZHOU_BALANCED",
      rationale: `\u5747\u8861\uFF1A\u8FDB\u653B\u6743\u91CD${attack.toFixed(2)}\uFF0C${projection.shanten}\u5411\u542C\uFF0C\u5927\u724C\u6F5C\u529B${route.toFixed(2)}\uFF0C\u98CE\u9669${risk.toFixed(2)}\u3002`
    };
  });
  return finishDecision(scored, GUIZHOU_BALANCED_VERSION);
}

// Agent/algorithm/guizhou.ts
var GUIZHOU_ALGORITHM_VERSION = "guizhou-logic-v1";
var GUIZHOU_CONSERVATIVE_V2_VERSION = "guizhou-conservative-v2";
var WEIGHTS3 = {
  conservative: { speed: 1.35, waits: 1.45, ukeire: 1.25, value: 0.48, safety: 1.25, calls: 1.45, variance: -0.45 },
  aggressive: { speed: 1.05, waits: 1, ukeire: 1, value: 1, safety: 0.68, calls: 0.82, variance: 0.2 },
  high_variance: { speed: 0.65, waits: 0.48, ukeire: 0.58, value: 1.65, safety: 0.18, calls: 0.42, variance: 1 }
};
var CONSERVATIVE_V2_WEIGHTS = {
  ...WEIGHTS3,
  conservative: {
    speed: 1.45,
    waits: 1.55,
    ukeire: 1.35,
    value: 0.3,
    safety: 1.35,
    calls: 0.95,
    variance: -0.3
  }
};
function decideGuizhou(request) {
  if (request.snapshot.phase === "exchange") {
    const result = chooseExchange(request.snapshot, request.strategy.profile, request.candidates.flatMap((c) => c.action.type === "exchange" ? [c.action] : []));
    const candidate = request.candidates.find((c) => c.action.type === "exchange" && exchangeKey(c.action.cards) === exchangeKey(result.action.cards));
    return {
      actionId: candidate.actionId,
      confidence: 0.6,
      reasonCode: "OPENING_EXCHANGE_EXPECTED_UTILITY",
      rationale: result.rationale,
      model: request.strategy.profile === "balanced" ? GUIZHOU_BALANCED_VERSION : request.strategy.profile === "high_variance" ? GUIZHOU_HIGH_VARIANCE_V2_VERSION : GUIZHOU_CONSERVATIVE_V3_VERSION
    };
  }
  const candidates = preferMissingSuitActions(request.snapshot, request.candidates, (c) => c.action);
  if (candidates.length !== request.candidates.length) request = { ...request, candidates };
  if (request.strategy.profile === "balanced") return decideBalanced(request);
  if (request.strategy.profile === "conservative" && request.strategy.strategyVersion === GUIZHOU_CONSERVATIVE_V3_VERSION) {
    return decideConservativeV3(request);
  }
  if (request.strategy.profile === "high_variance" && (!request.strategy.strategyVersion || request.strategy.strategyVersion === GUIZHOU_HIGH_VARIANCE_V2_VERSION)) {
    return decideHighVarianceV2(request);
  }
  const conservativeV2 = isConservativeV2(request);
  const model = conservativeV2 ? GUIZHOU_CONSERVATIVE_V2_VERSION : GUIZHOU_ALGORITHM_VERSION;
  const immediateWin = winDecision(request.snapshot, model);
  if (immediateWin) return immediateWin;
  if (request.candidates.length === 1) {
    return {
      actionId: request.candidates[0].actionId,
      confidence: 0.95,
      reasonCode: "ONLY_LEGAL_ACTION",
      rationale: "\u5F53\u524D\u53EA\u6709\u4E00\u4E2A\u5408\u6CD5\u5019\u9009\u52A8\u4F5C\u3002",
      model
    };
  }
  const profile = request.strategy.profile;
  const scored = request.candidates.map((candidate) => scoreCandidate(request, candidate, profile, conservativeV2));
  return finishDecision(scored, model);
}
function isConservativeV2(request) {
  return request.strategy.profile === "conservative" && request.strategy.strategyVersion === GUIZHOU_CONSERVATIVE_V2_VERSION;
}
function scoreCandidate(request, candidate, profile, conservativeV2) {
  const projection = projectCandidate(request.snapshot, candidate);
  const action = candidate.action;
  const weights = conservativeV2 ? CONSERVATIVE_V2_WEIGHTS : WEIGHTS3;
  let score2 = structuralScore(projection, profile, weights, projection.pattern.guizhou);
  if (action.type === "bao_ting") {
    score2 += profile === "conservative" ? conservativeV2 ? 980 : 1050 : profile === "aggressive" ? 760 : 220;
  }
  const chargesChicken = (action.type === "discard" || action.type === "bao_ting") && candidate.features.wouldChargeChicken;
  if (chargesChicken) {
    if (profile === "conservative" && !projection.isTing) {
      score2 += conservativeV2 ? conservativeV2ChickenAdjustment(candidate) : -2400;
    }
    if (profile === "aggressive") score2 += 180 + candidate.features.earlyChargeChickenValue * 220;
    if (profile === "high_variance") score2 += 780 + candidate.features.earlyChargeChickenValue * 300;
  }
  if (action.type === "pass") {
    score2 += profile === "conservative" ? conservativeV2 ? 80 : 210 : 20;
  }
  if (action.type === "peng") {
    score2 += profile === "conservative" ? conservativeV2 ? -40 : -120 : profile === "aggressive" ? 130 : 310;
    if (isResponsibilityChickenClaim(request, action.discard)) {
      score2 += projection.isTing ? profile === "conservative" ? conservativeV2 ? 240 : 180 : profile === "aggressive" ? 360 : 650 : profile === "conservative" ? conservativeV2 ? -120 : -420 : profile === "aggressive" ? 80 : 420;
    }
  }
  if (action.type === "ming_gang" || action.type === "an_gang" || action.type === "bu_gang") {
    score2 += profile === "conservative" ? conservativeV2 ? 480 : 260 : profile === "aggressive" ? 540 : 920;
    if (!request.snapshot.self.hasTongXingZheng) score2 += conservativeV2 ? 220 : 180;
    score2 -= candidate.features.opponentPressure * (profile === "conservative" ? conservativeV2 ? 360 : 480 : 220);
  }
  return {
    candidate,
    projection,
    score: score2,
    reasonCode: reasonCode2(action.type, projection.isTing, chargesChicken),
    rationale: rationale2(action.type, projection, profile, chargesChicken)
  };
}
function conservativeV2ChickenAdjustment(candidate) {
  const { earlyChargeChickenValue, opponentPressure: opponentPressure2 } = candidate.features;
  return -720 + earlyChargeChickenValue * 180 - opponentPressure2 * 220;
}
function isResponsibilityChickenClaim(request, card) {
  if (!isChangJi(card)) return false;
  const discarded = Object.values(request.snapshot.discardsByPlayer).flat().filter((candidate) => cardEq(candidate, card));
  return discarded.length === 1;
}
function reasonCode2(actionType, isTing, chargesChicken) {
  if (actionType === "bao_ting") return "GUIZHOU_BAO_TING";
  if (chargesChicken) return "GUIZHOU_CHARGE_CHICKEN";
  if (isTing && actionType === "discard") return "GUIZHOU_FAST_WIDE_TING";
  if (actionType === "pass") return "GUIZHOU_KEEP_HAND";
  if (actionType === "peng") return "GUIZHOU_PENG_VALUE";
  if (actionType.includes("gang")) return "GUIZHOU_GANG_PASSPORT";
  return "GUIZHOU_STRUCTURE";
}
function rationale2(actionType, projection, profile, chargesChicken) {
  const progress = projection.isTing ? `\u8FDB\u5165${projection.waitKinds}\u79CD\u3001\u7EA6${projection.waitRemaining}\u5F20\u7684\u542C\u724C` : `\u4FDD\u6301${projection.shanten}\u5411\u542C\u548C\u7EA6${projection.ukeireRemaining}\u5F20\u8FDB\u5F20`;
  if (actionType === "bao_ting") return `\u62A5\u542C\u53EF\u9501\u5B9A\u8D35\u5DDE\u62A5\u542C\u6536\u76CA\uFF1B\u52A8\u4F5C\u540E${progress}\u3002`;
  if (chargesChicken) return `${profile}\u7B56\u7565\u8BC4\u4F30\u51B2\u950B\u9E21\u6536\u76CA\u4E0E\u8D23\u4EFB\u9E21\u98CE\u9669\u540E\u9009\u62E9\u8BE5\u724C\uFF1B\u52A8\u4F5C\u540E${progress}\u3002`;
  if (actionType === "pass") return `\u8FC7\u724C\u4FDD\u7559\u624B\u724C\u5F39\u6027\uFF0C\u907F\u514D\u65E0\u6536\u76CA\u526F\u9732\uFF1B\u5F53\u524D${progress}\u3002`;
  if (actionType === "peng") return `\u78B0\u540E\u6700\u4F73\u51FA\u724C\u8DEF\u5F84${progress}\uFF0C\u5DF2\u8BA1\u5165\u526F\u9732\u548C\u8D23\u4EFB\u9E21\u98CE\u9669\u3002`;
  if (actionType.includes("gang")) return `\u6760\u724C\u53EF\u83B7\u5F97\u6760\u5206\u548C\u901A\u884C\u8BC1\uFF1B\u6760\u540E\u7ED3\u6784${progress}\uFF0C\u5E76\u5DF2\u6263\u9664\u62A2\u6760\u4E0E\u6760\u4E0A\u70AE\u98CE\u9669\u3002`;
  return `${progress}\uFF0C\u5E76\u517C\u987E\u6E05\u4E00\u8272\u3001\u5927\u5BF9\u5B50\u3001\u5355\u540A\u3001\u4E03\u5BF9\u548C\u9E21\u724C\u4EF7\u503C\u3002`;
}

// Agent/algorithm/index.ts
var MahjongLogicDecisionEngine = class {
  decide(request) {
    const strategy = resolveAgentStrategyConfig(request.strategy);
    const resolvedRequest = { ...request, strategy };
    return decideGuizhou(resolvedRequest);
  }
};

// artifacts/evaluation-chicken.ts
function chickenMetrics(result, context, target, scoring, rules) {
  const zero = {
    ordinaryNet: 0,
    chargeNet: 0,
    responsibilityNet: 0,
    chargeReceived: 0,
    chargePaid: 0,
    responsibilityReceived: 0,
    responsibilityPaid: 0,
    notTingPaid: 0,
    notTingOwnChickenPaid: 0,
    notTingOpponentChickenPaid: 0,
    receivedFromNotTing: 0,
    responsibilityHolderCount: 0,
    responsibilitySourceCount: 0,
    reconciled: true
  };
  const adjustments = result.paymentType === "liuju" ? {} : calcResponsibilityJiAdjustments(context.table.discardRecords, result.fanPaiJiCards, scoring, rules);
  const first = /* @__PURE__ */ new Set();
  for (const record of context.table.discardRecords) {
    if (!rules.enabled.changJi || !rules.enabled.chongFengJi || !rules.changJiCards.some((c) => cardEq(c, record.card))) continue;
    const key = `${record.card.suit}:${record.card.rank}`;
    if (first.has(key)) continue;
    first.add(key);
    if (record.claimedBy === void 0) continue;
    if (record.claimedBy === target) zero.responsibilityHolderCount++;
    if (record.playerId === target) zero.responsibilitySourceCount++;
  }
  if (result.paymentType === "liuju") return zero;
  const burned = Object.values(result.huDetails ?? {}).some((d) => d?.specialHu.some((s) => s === "qiang_gang" || s === "gang_shang_pao")) ? result.dianPaoPlayer : void 0;
  const charge = (id) => id === burned ? 0 : result.playerCards[id].revealedJi.filter((j) => j.isChongFengJi).reduce((sum, j) => {
    const gold = rules.enabled.fanPaiJi && rules.enabled.jinJi && result.fanPaiJiCards?.some((c) => cardEq(c, j.card));
    return sum + scoring.ji.changJiScore * (gold ? scoring.ji.jinJiMultiplier : 1) * scoring.ji.chongFengJiMultiplier;
  }, 0);
  let reconstructed = 0;
  for (const other of [0, 1, 2, 3]) {
    if (other === target) continue;
    const mine = result.tingStatus[target];
    const theirs = result.tingStatus[other];
    const ownSign = mine ? 1 : theirs ? -1 : 0;
    const otherSign = theirs ? -1 : mine ? 1 : 0;
    const ownBonus = adjustments[target]?.[other] ?? 0;
    const otherBonus = adjustments[other]?.[target] ?? 0;
    const own = result.jiScores[target] + ownBonus;
    const opp = result.jiScores[other] + otherBonus;
    reconstructed += ownSign * own + otherSign * opp;
    const ch = ownSign * charge(target) + otherSign * charge(other);
    const resp = ownSign * ownBonus + otherSign * otherBonus;
    zero.chargeNet += ch;
    zero.chargeReceived += Math.max(0, ch);
    zero.chargePaid += Math.max(0, -ch);
    zero.responsibilityNet += resp;
    zero.responsibilityReceived += Math.max(0, resp);
    zero.responsibilityPaid += Math.max(0, -resp);
    zero.ordinaryNet += ownSign * (result.jiScores[target] - charge(target)) + otherSign * (result.jiScores[other] - charge(other));
    if (!mine && theirs) {
      zero.notTingPaid += own + opp;
      zero.notTingOwnChickenPaid += own;
      zero.notTingOpponentChickenPaid += opp;
    }
    if (mine && !theirs) zero.receivedFromNotTing += own + opp;
  }
  zero.reconciled = Math.abs(reconstructed - result.scoreBreakdowns[target].ji) < 1e-8;
  return zero;
}

// artifacts/decision-algorithm-evaluation.ts
var VARIANTS = [
  "random",
  "fallback-conservative",
  "fallback-aggressive",
  "fallback-high_variance",
  "guizhou-conservative",
  "guizhou-conservative-v2",
  "guizhou-conservative-v3",
  "guizhou-balanced",
  "guizhou-aggressive",
  "guizhou-high_variance",
  "guizhou-high_variance-v2"
];
function resolveEvaluationRules(gangBaseScore) {
  return {
    gameRules: validateGameRules(),
    openingExchange: null,
    chickenRules: JIAN_GANG_FIVE.chickenRules,
    scoringRules: gangBaseScore === void 0 ? JIAN_GANG_FIVE.scoringRules : createScoringRules({
      ...JIAN_GANG_FIVE.scoringRules,
      gangScores: { ming: gangBaseScore, an: gangBaseScore * 2, bu: gangBaseScore }
    })
  };
}
function parseArgs() {
  const args = process.argv.slice(2);
  const read = (name) => {
    const index = args.indexOf(name);
    return index >= 0 ? args[index + 1] : void 0;
  };
  const variant = read("--variant") ?? "";
  if (!VARIANTS.includes(variant)) {
    throw new Error(`--variant must be one of: ${VARIANTS.join(", ")}`);
  }
  const seedStart = Number(read("--seed-start") ?? 20260910);
  const seedCount = Number(read("--seed-count") ?? 50);
  if (!Number.isInteger(seedStart) || !Number.isInteger(seedCount) || seedCount <= 0) {
    throw new Error("--seed-start and --seed-count must be integers; seed-count must be positive");
  }
  const opponents = read("--opponents") ?? "fixed-seeded-reference-v1";
  if (opponents !== "fixed-seeded-reference-v1" && opponents !== "guizhou-high_variance" && opponents !== "guizhou-high_variance-v2" && opponents !== "guizhou-conservative-v2" && opponents !== "guizhou-conservative-v3" && opponents !== "guizhou-balanced" && opponents !== "guizhou-aggressive" && opponents !== "guizhou-mixed-v2-high_variance-aggressive" && opponents !== "guizhou-mixed-v2-high_variance-high_variance" && opponents !== "guizhou-mixed-v3-high_variance-high_variance") {
    throw new Error(
      "--opponents must be fixed-seeded-reference-v1, guizhou-high_variance, guizhou-high_variance-v2, guizhou-conservative-v2, guizhou-conservative-v3, guizhou-balanced, guizhou-aggressive, guizhou-mixed-v2-high_variance-aggressive or guizhou-mixed-v2-high_variance-high_variance, or guizhou-mixed-v3-high_variance-high_variance"
    );
  }
  const progressArg = read("--progress-every");
  const progressEvery = progressArg === void 0 ? void 0 : Number(progressArg);
  if (progressEvery !== void 0 && (!Number.isInteger(progressEvery) || progressEvery <= 0)) {
    throw new Error("--progress-every must be a positive integer");
  }
  const defaultWorkers = Math.max(1, Math.min(6, availableParallelism() - 1));
  const workers = Number(read("--workers") ?? defaultWorkers);
  if (!Number.isInteger(workers) || workers <= 0) {
    throw new Error("--workers must be a positive integer");
  }
  const gangBaseScoreArg = read("--gang-score");
  const gangBaseScore = gangBaseScoreArg === void 0 ? void 0 : Number(gangBaseScoreArg);
  if (args.includes("--gang-score") && (gangBaseScore === void 0 || !Number.isFinite(gangBaseScore) || gangBaseScore < 0)) {
    throw new Error("--gang-score must be a non-negative finite number");
  }
  return {
    variant,
    seedStart,
    seedCount,
    opponents,
    progressEvery,
    workers,
    planPath: read("--plan"),
    output: read("--output"),
    gangBaseScore
  };
}
function loadEvaluationPlan(path) {
  const source = readFileSync(path, "utf8");
  const plan = JSON.parse(source);
  if (plan.format !== "rzmajiang-evaluation-plan" || plan.schemaVersion !== 1 || !Array.isArray(plan.rounds) || plan.rounds.length === 0) {
    throw new Error("--plan must be a non-empty rzmajiang-evaluation-plan schemaVersion 1 file");
  }
  const seenRounds = /* @__PURE__ */ new Set();
  const seenSeeds = /* @__PURE__ */ new Set();
  for (const [index, item] of plan.rounds.entries()) {
    if (item.round !== index + 1 || seenRounds.has(item.round)) {
      throw new Error(`Plan round must be unique, contiguous and 1-based; invalid index ${index}`);
    }
    if (!Number.isSafeInteger(item.seed) || item.seed < 0 || item.seed > 4294967295 || seenSeeds.has(item.seed)) {
      throw new Error(`Plan seed must be a unique uint32; invalid round ${item.round}`);
    }
    if (![0, 1, 2, 3].includes(item.targetSeat)) {
      throw new Error(`Plan targetSeat must be 0, 1, 2 or 3; invalid round ${item.round}`);
    }
    seenRounds.add(item.round);
    seenSeeds.add(item.seed);
  }
  return { plan, sha256: createHash("sha256").update(source).digest("hex") };
}
function makeTelemetry() {
  return {
    decisions: 0,
    latencyMs: [],
    legalSelections: 0,
    mustHuOpportunities: 0,
    mustHuSelections: 0,
    actionCounts: {},
    chickenCharges: 0,
    featureObservations: 0,
    shantenSum: 0,
    ukeireSum: 0,
    firstTingOwnDecision: null,
    firstTingTurn: null,
    firstTingWaitKinds: null,
    firstTingWaitRemaining: null,
    actionDigest: []
  };
}
function actionKey(action) {
  if (action.type === "discard") return `${action.type}:${action.card}`;
  if (action.type === "peng" || action.type === "ming_gang") return `${action.type}:${action.discard}`;
  if (action.type === "an_gang") return `${action.type}:${action.cards.join(",")}`;
  if (action.type === "bu_gang") return `${action.type}:${action.card}`;
  if (action.type === "bao_ting") return `${action.type}:${action.card}`;
  return action.type;
}
function actionIsAvailable(action, snapshot) {
  return snapshot.availableActions.some((candidate) => actionKey(candidate) === actionKey(action));
}
function chooseReferenceAction(snapshot, seed) {
  const actions = snapshot.availableActions;
  const hu = actions.find((action) => action.type === "hu");
  if (hu) return hu;
  const selfGang = actions.find((action) => action.type === "an_gang" || action.type === "bu_gang");
  if (selfGang) return selfGang;
  const peng = actions.find((action) => action.type === "peng");
  if (peng) return peng;
  const mingGang = actions.find((action) => action.type === "ming_gang");
  if (mingGang) return mingGang;
  const pass = actions.find((action) => action.type === "pass");
  if (pass) return pass;
  const discards = actions.filter((action) => action.type === "discard");
  if (discards.length > 0) {
    const mixed = (seed ^ snapshot.turnCount * 1103515245 ^ snapshot.playerId * 2654435761) >>> 0;
    return discards[mixed % discards.length];
  }
  return actions[0];
}
function makeReferenceController(seed) {
  return { onActionRequest: (snapshot) => chooseReferenceAction(snapshot, seed) };
}
function makeGuizhouOpponentController(gameSeed, playerId, profile, strategyVersion) {
  const logic = new MahjongLogicDecisionEngine();
  return {
    onActionRequest(snapshot) {
      const request = createAgentDecisionRequest({
        requestId: `opponent-${playerId}-${snapshot.decisionId}`,
        sessionId: `opponent-${gameSeed}-${playerId}`,
        snapshot,
        strategy: {
          profile,
          decisionMode: "algorithm",
          algorithmRuleSet: "guizhou",
          strategyVersion
        }
      });
      const decision = logic.decide(request);
      const selected = request.candidates.find((candidate) => candidate.actionId === decision.actionId);
      if (!selected) throw new Error(`Opponent algorithm returned unknown actionId: ${decision.actionId}`);
      return selected.action;
    }
  };
}
function profileFromVariant(variant) {
  if (variant === "guizhou-high_variance-v2") return "high_variance";
  if (variant === "guizhou-conservative-v3") return "conservative";
  if (variant === "guizhou-conservative-v2") return "conservative";
  if (variant === "guizhou-balanced") return "balanced";
  if (variant.endsWith("conservative")) return "conservative";
  if (variant.endsWith("high_variance")) return "high_variance";
  return "aggressive";
}
function makeMixedOpponentController(seed, targetSeat, playerId, opponents) {
  const clockwiseDistance = (playerId - targetSeat + 4) % 4;
  if (clockwiseDistance === 1) {
    const strategyVersion = opponents === "guizhou-mixed-v3-high_variance-high_variance" ? "guizhou-conservative-v3" : "guizhou-conservative-v2";
    return makeGuizhouOpponentController(seed, playerId, "conservative", strategyVersion);
  }
  if (clockwiseDistance === 2) {
    return makeGuizhouOpponentController(seed, playerId, "high_variance");
  }
  return opponents === "guizhou-mixed-v2-high_variance-high_variance" || opponents === "guizhou-mixed-v3-high_variance-high_variance" ? makeGuizhouOpponentController(seed, playerId, "high_variance") : makeGuizhouOpponentController(seed, playerId, "aggressive");
}
function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = state + 1831565813 >>> 0;
    let value = state;
    value = Math.imul(value ^ value >>> 15, value | 1);
    value ^= value + Math.imul(value ^ value >>> 7, value | 61);
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  };
}
function recordCandidate(candidate, snapshot, telemetry) {
  if (!candidate?.features) return;
  const features = candidate.features;
  telemetry.featureObservations += 1;
  telemetry.shantenSum += features.shantenAfter;
  telemetry.ukeireSum += features.ukeireRemaining;
  if (features.wouldChargeChicken) telemetry.chickenCharges += 1;
  if (features.isTingAfter && telemetry.firstTingOwnDecision === null) {
    telemetry.firstTingOwnDecision = telemetry.decisions;
    telemetry.firstTingTurn = snapshot.turnCount;
    telemetry.firstTingWaitKinds = features.waitKindsAfter;
    telemetry.firstTingWaitRemaining = features.waitRemainingAfter;
  }
}
function makeTargetController(variant, gameSeed, telemetry) {
  const profile = profileFromVariant(variant);
  const randomAI = new RandomAI();
  const random = seededRandom(gameSeed ^ 2712847316);
  const logic = new MahjongLogicDecisionEngine();
  return {
    onActionRequest(snapshot) {
      telemetry.decisions += 1;
      const hasHu = snapshot.availableActions.some((action2) => action2.type === "hu");
      if (hasHu) telemetry.mustHuOpportunities += 1;
      let action;
      let selectedCandidate;
      const startedAt = performance.now();
      if (variant === "random") {
        const originalRandom = Math.random;
        Math.random = random;
        try {
          action = randomAI.onActionRequest(snapshot);
        } finally {
          Math.random = originalRandom;
        }
        telemetry.latencyMs.push(performance.now() - startedAt);
        const candidates = createAgentCandidates(snapshot);
        selectedCandidate = candidates.find((candidate) => actionKey(candidate.action) === actionKey(action));
      } else if (variant.startsWith("fallback-")) {
        const candidates = createAgentCandidates(snapshot);
        selectedCandidate = chooseFallbackCandidate(snapshot, profile, candidates);
        action = selectedCandidate.action;
        telemetry.latencyMs.push(performance.now() - startedAt);
      } else {
        const request = createAgentDecisionRequest({
          requestId: `eval-${snapshot.decisionId}`,
          sessionId: `eval-${gameSeed}`,
          snapshot,
          strategy: {
            profile,
            decisionMode: "algorithm",
            algorithmRuleSet: "guizhou",
            strategyVersion: variant === "guizhou-high_variance-v2" ? "guizhou-high-variance-v2" : variant === "guizhou-conservative-v2" || variant === "guizhou-conservative-v3" ? variant : variant === "guizhou-high_variance" ? "guizhou-logic-v1" : void 0
          }
        });
        const decision = logic.decide(request);
        selectedCandidate = request.candidates.find((candidate) => candidate.actionId === decision.actionId);
        if (!selectedCandidate) throw new Error(`Algorithm returned unknown actionId: ${decision.actionId}`);
        action = selectedCandidate.action;
        telemetry.latencyMs.push(performance.now() - startedAt);
      }
      if (actionIsAvailable(action, snapshot)) telemetry.legalSelections += 1;
      if (hasHu && action.type === "hu") telemetry.mustHuSelections += 1;
      telemetry.actionCounts[action.type] = (telemetry.actionCounts[action.type] ?? 0) + 1;
      telemetry.actionDigest.push(`${snapshot.decisionId}:${actionKey(action)}`);
      recordCandidate(selectedCandidate, snapshot, telemetry);
      return action;
    }
  };
}
function settlementDigest(result) {
  if (!result) return "no-settlement";
  return JSON.stringify({
    paymentType: result.paymentType,
    totals: result.totals,
    huPlayers: result.huPlayers,
    dianPaoPlayer: result.dianPaoPlayer,
    tingStatus: result.tingStatus
  });
}
function gameRecord(round2, seed, targetSeat, result, error, eventCount, telemetry, bigHandTingAtEnd) {
  const completed = Boolean(result);
  const won = Boolean(result?.huPlayers?.includes(targetSeat));
  const detail = result?.huDetails?.[targetSeat];
  const breakdown = result?.scoreBreakdowns[targetSeat];
  const patterns = detail?.patterns ?? [];
  const chongFengJiCount = result?.playerCards[targetSeat].revealedJi.filter((ji) => ji.isChongFengJi).length ?? 0;
  const huSeats = result?.huPlayers?.length ? result.huPlayers : result?.huPlayer != null ? [result.huPlayer] : [];
  const huSeat = huSeats[0] ?? null;
  const huScore = huSeat === null ? null : result?.totals[huSeat] ?? null;
  const topScore = result ? Math.max(...Object.values(result.totals)) : null;
  return {
    round: round2,
    seed,
    targetSeat,
    completed,
    error,
    netScore: result?.totals[targetSeat] ?? 0,
    huSeat,
    huScore,
    topScore,
    winnerNotTop: huScore !== null && topScore !== null && huScore < topScore,
    winnerNegative: huScore !== null && huScore < 0,
    multiWinner: huSeats.length > 1,
    won,
    selfDraw: won && result?.paymentType === "zimo",
    dealtIn: result?.dianPaoPlayer === targetSeat,
    liuju: result?.paymentType === "liuju",
    liujuTing: result?.paymentType === "liuju" && Boolean(result.tingStatus[targetSeat]),
    bigHandWin: won && hasBigHandPattern(patterns),
    endTing: Boolean(result?.tingStatus[targetSeat]),
    bigHandEndTing: won ? hasBigHandPattern(patterns) : bigHandTingAtEnd,
    chongJiGame: chongFengJiCount > 0,
    chongFengJiCount,
    finalPatternScore: won ? detail?.finalPatternScore ?? 0 : 0,
    patternComponent: breakdown?.pattern ?? 0,
    jiComponent: breakdown?.ji ?? 0,
    gangComponent: breakdown?.gang ?? 0,
    firstTingOwnDecision: telemetry.firstTingOwnDecision,
    firstTingTurn: telemetry.firstTingTurn,
    firstTingWaitKinds: telemetry.firstTingWaitKinds,
    firstTingWaitRemaining: telemetry.firstTingWaitRemaining,
    decisions: telemetry.decisions,
    latencyMs: telemetry.latencyMs,
    legalSelections: telemetry.legalSelections,
    mustHuOpportunities: telemetry.mustHuOpportunities,
    mustHuSelections: telemetry.mustHuSelections,
    actionCounts: telemetry.actionCounts,
    chickenCharges: telemetry.chickenCharges,
    featureObservations: telemetry.featureObservations,
    shantenSum: telemetry.shantenSum,
    ukeireSum: telemetry.ukeireSum,
    zeroSumInvariant: result ? Object.values(result.totals).reduce((sum, score2) => sum + score2, 0) === 0 : false,
    digest: `${eventCount}|${settlementDigest(result)}|${telemetry.actionDigest.join("|")}`
  };
}
function runGame(variant, round2, seed, targetSeat, opponents, rules) {
  const telemetry = makeTelemetry();
  let settlement;
  let eventCount = 0;
  const engine = new GameEngine(rules);
  engine.on("decision:snapshot", () => {
    eventCount += 1;
  });
  engine.on("game:over", (event) => {
    eventCount += 1;
    settlement = event.result;
  });
  for (let playerId = 0; playerId < 4; playerId = playerId + 1) {
    const controller = playerId === targetSeat ? makeTargetController(variant, seed ^ targetSeat * 2654435769, telemetry) : opponents === "guizhou-mixed-v2-high_variance-aggressive" || opponents === "guizhou-mixed-v2-high_variance-high_variance" || opponents === "guizhou-mixed-v3-high_variance-high_variance" ? makeMixedOpponentController(seed, targetSeat, playerId, opponents) : opponents === "guizhou-high_variance" ? makeGuizhouOpponentController(seed, playerId, "high_variance") : opponents === "guizhou-high_variance-v2" ? makeGuizhouOpponentController(seed, playerId, "high_variance", "guizhou-high-variance-v2") : opponents === "guizhou-conservative-v2" ? makeGuizhouOpponentController(seed, playerId, "conservative", "guizhou-conservative-v2") : opponents === "guizhou-conservative-v3" ? makeGuizhouOpponentController(seed, playerId, "conservative", "guizhou-conservative-v3") : opponents === "guizhou-balanced" ? makeGuizhouOpponentController(seed, playerId, "balanced") : opponents === "guizhou-aggressive" ? makeGuizhouOpponentController(seed, playerId, "aggressive") : makeReferenceController(seed ^ playerId * 2246822507);
    engine.setAI(playerId, controller);
  }
  let error;
  try {
    engine.start({ seed, humanSeat: 1 });
  } catch (caught) {
    error = caught instanceof Error ? caught.stack ?? caught.message : String(caught);
  }
  const bigHandTingAtEnd = settlement ? getPlayerBigHandTingCards(engine.getPlayer(targetSeat)).length > 0 : false;
  const record = gameRecord(round2, seed, targetSeat, settlement, error, eventCount, telemetry, bigHandTingAtEnd);
  if (settlement) record.chicken = chickenMetrics(
    settlement,
    engine.getContext(),
    targetSeat,
    engine.getScoringRules(),
    engine.getChickenRules()
  );
  return record;
}
function runHomogeneousSelfPlaySeed(variant, taskId, seed, rules) {
  const telemetryByPlayer = [0, 1, 2, 3].map(() => makeTelemetry());
  let settlement;
  let eventCount = 0;
  const engine = new GameEngine(rules);
  engine.on("decision:snapshot", () => {
    eventCount += 1;
  });
  engine.on("game:over", (event) => {
    eventCount += 1;
    settlement = event.result;
  });
  for (let playerId = 0; playerId < 4; playerId = playerId + 1) {
    engine.setAI(
      playerId,
      makeTargetController(variant, seed ^ playerId * 2654435769, telemetryByPlayer[playerId])
    );
  }
  let error;
  try {
    engine.start({ seed, humanSeat: 1 });
  } catch (caught) {
    error = caught instanceof Error ? caught.stack ?? caught.message : String(caught);
  }
  return [0, 1, 2, 3].map((targetSeat) => ({ ...gameRecord(
    taskId * 4 + targetSeat + 1,
    seed,
    targetSeat,
    settlement,
    error,
    eventCount,
    telemetryByPlayer[targetSeat],
    settlement ? getPlayerBigHandTingCards(engine.getPlayer(targetSeat)).length > 0 : false
  ), chicken: settlement ? chickenMetrics(
    settlement,
    engine.getContext(),
    targetSeat,
    engine.getScoringRules(),
    engine.getChickenRules()
  ) : void 0 }));
}
function runEvaluationTask(task) {
  if (task.homogeneousSelfPlay) {
    return runHomogeneousSelfPlaySeed(task.variant, task.id, task.seed, task.rules);
  }
  if (task.targetSeat === null) throw new Error("Regular evaluation task requires targetSeat");
  return [runGame(
    task.variant,
    task.id + 1,
    task.seed,
    task.targetSeat,
    task.opponents,
    task.rules
  )];
}
function createEvaluationTasks(variant, seedStart, seedCount, opponents, rules, plan) {
  if (plan) {
    return plan.rounds.map((item) => ({
      id: item.round - 1,
      variant,
      seed: item.seed,
      targetSeat: item.targetSeat,
      opponents,
      homogeneousSelfPlay: false,
      rules
    }));
  }
  const homogeneousSelfPlay = variant === "guizhou-high_variance" && opponents === "guizhou-high_variance";
  const tasks = [];
  let id = 0;
  for (let offset = 0; offset < seedCount; offset += 1) {
    const seed = seedStart + offset;
    if (homogeneousSelfPlay) {
      tasks.push({ id, variant, seed, targetSeat: null, opponents, homogeneousSelfPlay, rules });
      id += 1;
      continue;
    }
    for (let seat = 0; seat < 4; seat = seat + 1) {
      tasks.push({ id, variant, seed, targetSeat: seat, opponents, homogeneousSelfPlay, rules });
      id += 1;
    }
  }
  return tasks;
}
function startWorkerRuntime() {
  if (!parentPort) throw new Error("Evaluation worker requires a parent port");
  parentPort.on("message", (task) => {
    try {
      parentPort.postMessage({ taskId: task.id, records: runEvaluationTask(task) });
    } catch (caught) {
      const error = caught instanceof Error ? caught.stack ?? caught.message : String(caught);
      parentPort.postMessage({ taskId: task.id, error });
    }
  });
}
async function runEvaluationTasks(tasks, requestedWorkers, onRecords) {
  const workersUsed = Math.max(1, Math.min(requestedWorkers, tasks.length));
  if (workersUsed === 1) {
    const records = [];
    for (const task of tasks) {
      const batch = runEvaluationTask(task);
      records.push(...batch);
      onRecords(batch);
    }
    return { records, workersUsed };
  }
  return new Promise((resolve, reject) => {
    const records = [];
    const workerPool = [];
    let nextTask = 0;
    let terminatedWorkers = 0;
    let settled = false;
    const fail = (error) => {
      if (settled) return;
      settled = true;
      for (const worker of workerPool) void worker.terminate();
      reject(error);
    };
    const finishWorker = (worker) => {
      void worker.terminate().then(() => {
        terminatedWorkers += 1;
        if (!settled && terminatedWorkers === workersUsed) {
          settled = true;
          resolve({ records, workersUsed });
        }
      }, fail);
    };
    const dispatch = (worker) => {
      const task = tasks[nextTask];
      nextTask += 1;
      if (!task) {
        finishWorker(worker);
        return;
      }
      worker.postMessage(task);
    };
    for (let index = 0; index < workersUsed; index += 1) {
      const worker = new Worker(new URL(import.meta.url));
      workerPool.push(worker);
      worker.on("message", (result) => {
        if (result.error) {
          fail(new Error(`Evaluation worker task ${result.taskId} failed: ${result.error}`));
          return;
        }
        const batch = result.records ?? [];
        records.push(...batch);
        onRecords(batch);
        dispatch(worker);
      });
      worker.on("error", fail);
      dispatch(worker);
    }
  });
}
function mean(values) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}
function sampleStd(values) {
  if (values.length < 2) return 0;
  const average = mean(values);
  return Math.sqrt(values.reduce((sum, value) => sum + (value - average) ** 2, 0) / (values.length - 1));
}
function quantile(values, q) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const position = (sorted.length - 1) * q;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  if (lower === upper) return sorted[lower];
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower);
}
function maxOrZero(values) {
  return values.reduce((maximum, value) => Math.max(maximum, value), 0);
}
function round(value, digits = 4) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}
function rate(records, pick) {
  return records.length ? records.filter(pick).length / records.length : 0;
}
function summarize(variant, seedStart, seedCount, opponents, records, rules, reproducible, execution, planMetadata) {
  const completed = records.filter((record) => record.completed);
  const scores = completed.map((record) => record.netScore);
  const latencies = completed.flatMap((record) => record.latencyMs);
  const decisions = completed.reduce((sum, record) => sum + record.decisions, 0);
  const legalSelections = completed.reduce((sum, record) => sum + record.legalSelections, 0);
  const huOpportunities = completed.reduce((sum, record) => sum + record.mustHuOpportunities, 0);
  const huSelections = completed.reduce((sum, record) => sum + record.mustHuSelections, 0);
  const featureObservations = completed.reduce((sum, record) => sum + record.featureObservations, 0);
  const firstTing = completed.filter((record) => record.firstTingOwnDecision !== null);
  const actionCounts = {};
  for (const record of completed) {
    for (const [action, count] of Object.entries(record.actionCounts)) {
      actionCounts[action] = (actionCounts[action] ?? 0) + count;
    }
  }
  const average = mean(scores);
  const standardError = completed.length ? sampleStd(scores) / Math.sqrt(completed.length) : 0;
  const tailCount = Math.max(1, Math.ceil(scores.length * 0.05));
  const worstTail = [...scores].sort((a, b) => a - b).slice(0, tailCount);
  const huGames = completed.filter((record) => record.huSeat !== null);
  const winnerNotTopGames = huGames.filter((record) => record.winnerNotTop);
  const winnerNegativeGames = huGames.filter((record) => record.winnerNegative);
  return {
    schemaVersion: 3,
    generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    variant,
    protocol: {
      seedStart: planMetadata ? void 0 : seedStart,
      seedCount: planMetadata ? void 0 : seedCount,
      seatRotations: planMetadata ? 1 : 4,
      expectedGames: planMetadata?.roundCount ?? seedCount * 4,
      samplePlan: planMetadata,
      opponents,
      baseRulePreset: JIAN_GANG_FIVE.id,
      ...rules,
      opponentSeatAssignment: opponents === "guizhou-balanced" ? { clockwiseNext: opponents, opposite: opponents, clockwisePrevious: opponents } : opponents === "guizhou-high_variance" ? {
        clockwiseNext: "guizhou-high_variance",
        opposite: "guizhou-high_variance",
        clockwisePrevious: "guizhou-high_variance"
      } : opponents === "guizhou-high_variance-v2" ? {
        clockwiseNext: "guizhou-high_variance-v2",
        opposite: "guizhou-high_variance-v2",
        clockwisePrevious: "guizhou-high_variance-v2"
      } : opponents === "guizhou-conservative-v2" ? {
        clockwiseNext: "guizhou-conservative-v2",
        opposite: "guizhou-conservative-v2",
        clockwisePrevious: "guizhou-conservative-v2"
      } : opponents === "guizhou-conservative-v3" ? {
        clockwiseNext: "guizhou-conservative-v3",
        opposite: "guizhou-conservative-v3",
        clockwisePrevious: "guizhou-conservative-v3"
      } : opponents === "guizhou-mixed-v2-high_variance-aggressive" ? {
        clockwiseNext: "guizhou-conservative-v2",
        opposite: "guizhou-high_variance",
        clockwisePrevious: "guizhou-aggressive"
      } : opponents === "guizhou-mixed-v2-high_variance-high_variance" ? {
        clockwiseNext: "guizhou-conservative-v2",
        opposite: "guizhou-high_variance",
        clockwisePrevious: "guizhou-high_variance"
      } : opponents === "guizhou-mixed-v3-high_variance-high_variance" ? {
        clockwiseNext: "guizhou-conservative-v3",
        opposite: "guizhou-high_variance",
        clockwisePrevious: "guizhou-high_variance"
      } : void 0,
      execution,
      note: planMetadata ? "All variants consume the same pre-generated random seed and random target-seat plan in round order." : "All variants see the same initial seeds and rotate through all four player IDs."
    },
    hardChecks: {
      completedGames: completed.length,
      failedGames: records.length - completed.length,
      legalActionRate: decisions ? round(legalSelections / decisions) : 0,
      mandatoryHuRate: huOpportunities ? round(huSelections / huOpportunities) : 1,
      zeroSumGames: completed.filter((record) => record.zeroSumInvariant).length,
      reproducibleProbe: reproducible,
      chickenReconciledGames: completed.filter((record) => record.chicken?.reconciled).length
    },
    outcomes: {
      meanNetScore: round(average),
      meanNetScoreCi95: [round(average - 1.96 * standardError), round(average + 1.96 * standardError)],
      scoreStdDev: round(sampleStd(scores)),
      cvar5: round(mean(worstTail)),
      winRate: round(rate(completed, (record) => record.won)),
      selfDrawRate: round(rate(completed, (record) => record.selfDraw)),
      dealInRate: round(rate(completed, (record) => record.dealtIn)),
      drawRate: round(rate(completed, (record) => record.liuju)),
      drawTingRateAllGames: round(rate(completed, (record) => record.liujuTing)),
      drawTingRateConditional: round(
        completed.filter((record) => record.liuju).length ? completed.filter((record) => record.liujuTing).length / completed.filter((record) => record.liuju).length : 0
      ),
      bigHandWinRate: round(rate(completed, (record) => record.bigHandWin)),
      endTingRate: round(rate(completed, (record) => record.endTing)),
      bigHandEndTingRate: round(rate(completed, (record) => record.bigHandEndTing)),
      chongJiGameRate: round(rate(completed, (record) => record.chongJiGame)),
      meanChongFengJiCount: round(mean(completed.map((record) => record.chongFengJiCount))),
      meanPatternScoreOnWins: round(mean(completed.filter((record) => record.won).map((record) => record.finalPatternScore))),
      meanScoreComponents: {
        pattern: round(mean(completed.map((record) => record.patternComponent))),
        ji: round(mean(completed.map((record) => record.jiComponent))),
        gang: round(mean(completed.map((record) => record.gangComponent)))
      }
    },
    winnerOutcome: {
      completedGames: completed.length,
      huGames: huGames.length,
      liujuGames: completed.length - huGames.length,
      multiWinnerGames: huGames.filter((record) => record.multiWinner).length,
      winnerNotTopGames: winnerNotTopGames.length,
      winnerNotTopRateOfHuGames: round(winnerNotTopGames.length / Math.max(1, huGames.length)),
      winnerNotTopRateOfCompletedGames: round(winnerNotTopGames.length / Math.max(1, completed.length)),
      winnerNegativeGames: winnerNegativeGames.length,
      winnerNegativeRateOfHuGames: round(winnerNegativeGames.length / Math.max(1, huGames.length)),
      winnerNegativeRateOfCompletedGames: round(winnerNegativeGames.length / Math.max(1, completed.length)),
      note: "Main winner (huPlayers[0]) final net score. winnerNotTop = strictly below the round maximum. Liuju games are excluded from huGames rates."
    },
    chicken: {
      meanPerGame: Object.fromEntries([
        "ordinaryNet",
        "chargeNet",
        "responsibilityNet",
        "chargeReceived",
        "chargePaid",
        "responsibilityReceived",
        "responsibilityPaid",
        "notTingPaid",
        "notTingOwnChickenPaid",
        "notTingOpponentChickenPaid",
        "receivedFromNotTing",
        "responsibilityHolderCount",
        "responsibilitySourceCount"
      ].map((key) => [key, round(mean(completed.map((r) => Number(r.chicken?.[key] ?? 0))))])),
      notTingPaymentRate: round(rate(completed, (r) => (r.chicken?.notTingPaid ?? 0) > 0)),
      meanNotTingPaymentWhenPaid: round(mean(completed.filter((r) => (r.chicken?.notTingPaid ?? 0) > 0).map((r) => r.chicken.notTingPaid))),
      responsibilityHolderRate: round(rate(completed, (r) => (r.chicken?.responsibilityHolderCount ?? 0) > 0)),
      responsibilitySourceRate: round(rate(completed, (r) => (r.chicken?.responsibilitySourceCount ?? 0) > 0)),
      note: "ordinaryNet + chargeNet + responsibilityNet = actual ji net. Charge includes base and multiplier; responsibility is incremental surcharge. Not-ting payments overlap these categories, never add them again."
    },
    progress: {
      everTingCandidateRate: round(firstTing.length / Math.max(1, completed.length)),
      meanOwnDecisionAtFirstTing: round(mean(firstTing.map((record) => record.firstTingOwnDecision))),
      meanTurnAtFirstTing: round(mean(firstTing.map((record) => record.firstTingTurn))),
      meanWaitKindsAtFirstTing: round(mean(firstTing.map((record) => record.firstTingWaitKinds))),
      meanWaitRemainingAtFirstTing: round(mean(firstTing.map((record) => record.firstTingWaitRemaining))),
      meanSelectedShanten: featureObservations ? round(completed.reduce((sum, record) => sum + record.shantenSum, 0) / featureObservations) : 0,
      meanSelectedUkeireRemaining: featureObservations ? round(completed.reduce((sum, record) => sum + record.ukeireSum, 0) / featureObservations) : 0
    },
    behavior: {
      decisions,
      actionsPer100Decisions: Object.fromEntries(
        Object.entries(actionCounts).sort(([a], [b]) => a.localeCompare(b)).map(([action, count]) => [action, round(count * 100 / Math.max(1, decisions))])
      ),
      chickenChargesPer100Decisions: round(
        completed.reduce((sum, record) => sum + record.chickenCharges, 0) * 100 / Math.max(1, decisions)
      )
    },
    performance: {
      measuredDecisionCount: latencies.length,
      meanMs: round(mean(latencies)),
      p50Ms: round(quantile(latencies, 0.5)),
      p95Ms: round(quantile(latencies, 0.95)),
      p99Ms: round(quantile(latencies, 0.99)),
      maxMs: round(maxOrZero(latencies))
    },
    pairedScores: completed.map((record) => ({
      round: record.round,
      seed: record.seed,
      targetSeat: record.targetSeat,
      netScore: record.netScore,
      huSeat: record.huSeat,
      huScore: record.huScore,
      topScore: record.topScore,
      endTing: record.endTing,
      bigHandEndTing: record.bigHandEndTing,
      won: record.won,
      dealtIn: record.dealtIn,
      bigHandWin: record.bigHandWin,
      chongJiGame: record.chongJiGame,
      chicken: record.chicken
    })),
    failures: records.filter((record) => !record.completed).map((record) => ({
      round: record.round,
      seed: record.seed,
      targetSeat: record.targetSeat,
      error: record.error
    }))
  };
}
async function main() {
  const {
    variant,
    seedStart,
    seedCount,
    opponents,
    progressEvery,
    workers,
    planPath,
    output,
    gangBaseScore
  } = parseArgs();
  const rules = resolveEvaluationRules(gangBaseScore);
  const loadedPlan = planPath ? loadEvaluationPlan(planPath) : void 0;
  const probeSeed = loadedPlan?.plan.rounds[0].seed ?? seedStart - 1;
  const probeSeat = loadedPlan?.plan.rounds[0].targetSeat ?? 0;
  const probeA = runGame(variant, 0, probeSeed, probeSeat, opponents, rules);
  const probeB = runGame(variant, 0, probeSeed, probeSeat, opponents, rules);
  const reproducible = probeA.digest === probeB.digest;
  const tasks = createEvaluationTasks(
    variant,
    seedStart,
    seedCount,
    opponents,
    rules,
    loadedPlan?.plan
  );
  const totalGames = loadedPlan?.plan.rounds.length ?? seedCount * 4;
  const effectiveProgressEvery = progressEvery ?? Math.max(1, Math.floor(totalGames / 100));
  let completedGames = 0;
  let lastReportedGames = 0;
  const experimentStartedAt = performance.now();
  process.stderr.write(
    `[progress] ${variant} 0/${totalGames} (0.0%) elapsed=0s eta=calculating
`
  );
  const evaluation = await runEvaluationTasks(tasks, workers, (batch) => {
    completedGames += batch.length;
    if (completedGames - lastReportedGames >= effectiveProgressEvery || completedGames === totalGames) {
      lastReportedGames = completedGames;
      const elapsedSeconds = (performance.now() - experimentStartedAt) / 1e3;
      const gamesPerSecond = completedGames / Math.max(elapsedSeconds, Number.EPSILON);
      const etaSeconds = (totalGames - completedGames) / Math.max(gamesPerSecond, Number.EPSILON);
      process.stderr.write(
        `[progress] ${variant} ${completedGames}/${totalGames} (${(completedGames * 100 / totalGames).toFixed(1)}%) elapsed=${Math.round(elapsedSeconds)}s eta=${Math.round(etaSeconds)}s
`
      );
    }
  });
  const records = evaluation.records.sort((a, b) => a.round - b.round);
  const result = summarize(
    variant,
    seedStart,
    seedCount,
    opponents,
    records,
    rules,
    reproducible,
    {
      workers: evaluation.workersUsed,
      engineRuns: tasks.length + 2,
      scoredEngineRuns: tasks.length,
      reproducibilityProbeRuns: 2,
      homogeneousSelfPlayDeduplicated: tasks[0]?.homogeneousSelfPlay ?? false
    },
    loadedPlan && planPath ? { path: planPath, sha256: loadedPlan.sha256, roundCount: loadedPlan.plan.rounds.length } : void 0
  );
  const json = `${JSON.stringify(result, null, 2)}
`;
  if (output) writeFileSync(output, json, "utf8");
  process.stdout.write(JSON.stringify({
    variant,
    games: result.hardChecks.completedGames,
    failed: result.hardChecks.failedGames,
    meanNetScore: result.outcomes.meanNetScore,
    winRate: result.outcomes.winRate,
    dealInRate: result.outcomes.dealInRate,
    winnerNotTopRateOfHuGames: result.winnerOutcome.winnerNotTopRateOfHuGames,
    winnerNegativeRateOfHuGames: result.winnerOutcome.winnerNegativeRateOfHuGames,
    p95Ms: result.performance.p95Ms,
    reproducible,
    workers: evaluation.workersUsed,
    engineRuns: tasks.length + 2,
    scoredEngineRuns: tasks.length,
    output
  }));
}
if (isMainThread) {
  void main().catch((error) => {
    process.stderr.write(`${error instanceof Error ? error.stack ?? error.message : String(error)}
`);
    process.exitCode = 1;
  });
} else {
  startWorkerRuntime();
}
