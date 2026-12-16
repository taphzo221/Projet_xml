<?xml version="1.0" encoding="UTF-8"?>
<!-- Modèle générique : transforme une liste d'enregistrements en tableau HTML.
     Convient à un XML du type <racine><enregistrement champ="…"><sous-champ>…</sous-champ></enregistrement>…</racine>
     Les colonnes sont celles du premier enregistrement (attributs puis sous-éléments). -->
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
  <xsl:output method="html" encoding="UTF-8"/>

  <xsl:template match="/*">
    <h3><xsl:value-of select="name()"/> — <xsl:value-of select="count(*)"/> élément(s)</h3>
    <table class="xt">
      <thead>
        <tr>
          <xsl:for-each select="*[1]/@* | *[1]/*">
            <th><xsl:value-of select="name()"/></th>
          </xsl:for-each>
        </tr>
      </thead>
      <tbody>
        <xsl:for-each select="*">
          <tr>
            <xsl:for-each select="@* | *">
              <td><xsl:value-of select="."/></td>
            </xsl:for-each>
          </tr>
        </xsl:for-each>
      </tbody>
    </table>
  </xsl:template>
</xsl:stylesheet>
