/* Direct links for this isolated review; the ordinary prototype entry is unchanged. */
(()=>{const view=new URLSearchParams(location.search).get('connectorView');if(['discover','mine','logs'].includes(view)){goModule('sources');SproutsConnectors.view(view);}})();
