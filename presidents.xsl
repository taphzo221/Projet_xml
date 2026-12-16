<?xml version="1.0" encoding="UTF-8"?>
<!-- Les présidents : presidents.xml -> tableau HTML avec portraits -->
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
  <xsl:output method="html" encoding="UTF-8"/>

  <xsl:template match="/presidents">
    <table class="xt">
      <thead><tr><th></th><th>Rang</th><th>Président</th><th>Parti</th><th>Début</th><th>Fin</th></tr></thead>
      <tbody><xsl:apply-templates select="president"><xsl:sort select="@rang" data-type="number"/></xsl:apply-templates></tbody>
    </table>
  </xsl:template>

  <xsl:template match="president">
    <tr>
      <td><img src="{photo/@href}" alt="{nom}" width="44" height="44" style="border-radius:50%;object-fit:cover;object-position:50% 20%"/></td>
      <td><xsl:value-of select="@rang"/></td>
      <td><xsl:value-of select="prenom"/><xsl:text> </xsl:text><xsl:value-of select="nom"/></td>
      <td><xsl:value-of select="parti/@sigle"/></td>
      <td><xsl:value-of select="mandat/@debut"/></td>
      <td>
        <xsl:choose>
          <xsl:when test="mandat/@fin"><xsl:value-of select="mandat/@fin"/></xsl:when>
          <xsl:otherwise><strong>en fonction</strong></xsl:otherwise>
        </xsl:choose>
      </td>
    </tr>
  </xsl:template>
</xsl:stylesheet>
